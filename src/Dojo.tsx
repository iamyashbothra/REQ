import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import FujiPrint from "./components/FujiPrint";
import DojoLogo from "./components/DojoLogo";
import AdminLiveBar from "./components/AdminLiveBar";
import { TourHelpButton, TourProvider } from "./components/tour/TourProvider";
import type { TourId } from "./components/tour/types";
import { isAdminFreeUser } from "./auth/admin";
import { useLanguage } from "./i18n/language";
import { saveProgress, type ProgressPayload, type SessionUser } from "./auth/api";
import {
  belts,
  builds,
  flatLessons,
  getStageLessonCount,
  lessonById,
  stages,
  TOTAL_LESSONS,
  TOTAL_TOPICS,
  XP_PER_LESSON,
} from "./curriculum";
import {
  getFirstLockedRequirement,
  getStageProgress,
  isStageUnlocked,
  STAGE_UNLOCK_PERCENT,
} from "./curriculum/unlock";
import LessonView from "./components/LessonView";
import type { DepthMode, LanguageMode } from "./components/LessonView";
import CodingExercises from "./components/CodingExercises";
import ExerciseCompiler from "./components/ExerciseCompiler";
import LockedExerciseDialog from "./components/LockedExerciseDialog";
import PricingPage, { PricingOfferCard } from "./components/PricingPage";
import type { Difficulty, ExerciseQuestion } from "./exercises/types";
import {
  calculateExerciseXp,
  exerciseById,
  getExerciseXp,
  isExerciseFree,
  loadSolvedExercises,
  saveSolvedExercises,
} from "./exercises/xp";

const curriculumRoute = "#/curriculum";
const exercisesRoute = "#/exercises";
const pricingRoute = "#/pricing";
const homeRoute = "#/";

const shell = "mx-auto w-full max-w-[1392px] px-4 sm:px-9 lg:px-[4.25rem]";
const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";
const cta =
  "inline-flex min-h-13 items-center justify-center gap-5 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red";
const pad = (number: number) => String(number).padStart(2, "0");

type Route =
  | { view: "home" }
  | { view: "curriculum" }
  | { view: "exercises" }
  | { view: "exercise"; id: string }
  | { view: "pricing" }
  | { view: "lesson"; id: string };

function parseRoute(hash: string): Route {
  if (hash === curriculumRoute || hash === "#curriculum") {
    return { view: "curriculum" };
  }
  if (hash === pricingRoute || hash === "#pricing") {
    return { view: "pricing" };
  }
  if (hash === exercisesRoute) {
    return { view: "exercises" };
  }
  if (hash.startsWith("#/exercises/")) {
    const id = decodeURIComponent(hash.slice("#/exercises/".length));
    if (exerciseById.has(id)) {
      return { view: "exercise", id };
    }
    return { view: "exercises" };
  }
  if (hash.startsWith("#/lesson/")) {
    const id = decodeURIComponent(hash.slice("#/lesson/".length));
    if (lessonById.has(id)) {
      return { view: "lesson", id };
    }
    return { view: "curriculum" };
  }
  return { view: "home" };
}

function knownLessons(ids: string[]): Set<string> {
  return new Set(ids.filter((id) => lessonById.has(id)));
}

function Glyph({ name, size = 19 }: { name: string; size?: number }) {
  const marks: Record<string, ReactNode> = {
    arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
    down: <path d="m6 9 6 6 6-6" />,
    diagonal: <path d="M6 18 18 6M7 6h11v11" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    check: <path d="m5 12 4 4 10-10" />,
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z" />,
    bookmarkFilled: <path d="M6 4h12v17l-6-4-6 4Z" fill="currentColor" />,
    lock: (
      <>
        <rect x="5" y="11" width="14" height="10" rx="1.5" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {marks[name]}
    </svg>
  );
}

function Belt({ color, compact = false }: { color: string; compact?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 112 60"
      className={compact ? "w-12" : "w-28"}
      fill={color}
      stroke="#282923"
      strokeWidth="1.3"
      strokeLinejoin="round"
    >
      <path d="m7 17 47 6 51-6v12l-45 7L7 28Z" />
      <path d="m60 29-16 5-17 15 15 4 17-16 19 14 8-9Z" />
      <path d="m43 25 14-5 14 9-11 12-13-5Z" />
      <path
        d="m11 20 34 5m27 1 29-6M33 48l15-12m18 2 15 11"
        fill="none"
        stroke="#faf0db"
        strokeOpacity=".5"
      />
    </svg>
  );
}

function getAvatarStorageKey(userId: string) {
  return `dojo-avatar:${userId}`;
}

function loadStoredAvatar(userId: string): string | null {
  try {
    const value = localStorage.getItem(getAvatarStorageKey(userId));
    return value && value.startsWith("data:image/") ? value : null;
  } catch {
    return null;
  }
}

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("Could not read the selected image."));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported or corrupted image file."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process this image."));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        try {
          const webp = canvas.toDataURL("image/webp", 0.85);
          resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          reject(new Error("Could not encode this image."));
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function UserAvatarIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M5 19.5c.85-3.45 3.6-5.25 7-5.25s6.15 1.8 7 5.25" />
    </svg>
  );
}

function Header({
  route,
  xp,
  email,
  avatarUrl,
  onAvatarChange,
  darkMode,
  onToggleDark,
  onSignOut,
}: {
  route: Route;
  xp: number;
  email: string;
  avatarUrl: string | null;
  onAvatarChange: (next: string | null) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onSignOut: () => void;
}) {
  const { language, setLanguage } = useLanguage();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accountPanel, setAccountPanel] = useState<"menu" | "profile" | "settings">("menu");
  const [avatarError, setAvatarError] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inLearning = route.view === "curriculum" || route.view === "lesson";

  useEffect(() => {
    if (!accountMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false);
        setAccountPanel("menu");
        setAvatarError("");
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        setAccountPanel("menu");
        setAvatarError("");
        accountButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setAvatarError("");
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file (PNG, JPG, WebP, etc.).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Image must be 5 MB or smaller.");
      return;
    }

    setAvatarUploading(true);
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      onAvatarChange(dataUrl);
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setAvatarUploading(false);
    }
  }

  return (
    <header
      className="dojo-app-header sticky top-0 z-30 border-b border-rule/70 backdrop-blur-md"
      style={{ background: "color-mix(in srgb, var(--color-paper) 88%, transparent)" }}
    >
      <div
        className={`${shell} dojo-header-inner flex min-h-[60px] flex-wrap items-center justify-between gap-x-4 gap-y-0 sm:min-h-[78px] sm:gap-x-5`}
      >
        <a
          href={homeRoute}
          className="order-1 flex min-h-11 items-center gap-2 font-serif text-[1.22rem] font-semibold tracking-[-.055em] whitespace-nowrap sm:gap-2.5 sm:text-2xl"
        >
          <DojoLogo size="sm" className="sm:size-8" /> React Dojo
        </a>
        <nav
          aria-label="Main navigation"
          data-tour="header-nav"
          className="dojo-main-nav no-scrollbar order-3 flex min-h-10 w-full items-center gap-5 overflow-x-auto border-t border-rule/50 whitespace-nowrap sm:order-2 sm:min-h-11 sm:w-auto sm:gap-8 sm:border-t-0"
        >
          <a
            className={`flex min-h-10 shrink-0 items-center text-sm hover:text-vermilion sm:min-h-11 ${
              route.view === "home" ? "font-bold text-vermilion" : "text-muted"
            }`}
            aria-current={route.view === "home" ? "page" : undefined}
            href={homeRoute}
          >
            Home
          </a>
          <a
            className={`flex min-h-10 shrink-0 items-center text-sm hover:text-vermilion sm:min-h-11 ${
              inLearning ? "font-bold text-vermilion" : "text-muted"
            }`}
            aria-current={inLearning ? "page" : undefined}
            href={curriculumRoute}
          >
            Curriculum
          </a>
          <a
            className={`flex min-h-10 shrink-0 items-center text-sm hover:text-vermilion sm:min-h-11 ${
              route.view === "exercises" || route.view === "exercise"
                ? "font-bold text-vermilion"
                : "text-muted"
            }`}
            aria-current={
              route.view === "exercises" || route.view === "exercise" ? "page" : undefined
            }
            href={exercisesRoute}
          >
            <span className="sm:hidden">Exercises</span>
            <span className="hidden sm:inline">Coding Exercises</span>
          </a>
          <a
            className={`flex min-h-10 shrink-0 items-center gap-1.5 text-sm hover:text-vermilion sm:min-h-11 ${
              route.view === "pricing" ? "font-bold text-vermilion" : "text-muted"
            }`}
            aria-current={route.view === "pricing" ? "page" : undefined}
            href={pricingRoute}
          >
            Pricing
            <span className="hidden rounded-sm bg-vermilion/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-vermilion sm:inline">
              ₹X9
            </span>
          </a>
        </nav>
        <div className="order-2 flex items-center gap-2 sm:order-3 sm:gap-2.5">
          <button
            type="button"
            aria-pressed={language === "hi"}
            aria-label="Hinglish mode"
            title="Switch language"
            onClick={() => setLanguage(language === "hi" ? "en" : "hi")}
            className="min-h-10 rounded-md border border-rule bg-sheet px-2.5 text-xs font-semibold text-ink hover:border-vermilion"
          >
            {language === "hi" ? "Hinglish" : "English"}
          </button>
          <span
            data-tour="header-xp"
            className={`${micro} inline-flex border border-rule px-2.5 py-1.5 text-[10px] text-vermilion sm:px-3 sm:py-2 sm:text-xs`}
          >
            {xp} XP
          </span>
          <TourHelpButton
            currentTourId={
              route.view === "curriculum"
                ? "curriculum"
                : route.view === "lesson"
                  ? "lesson"
                  : route.view === "exercises"
                    ? "exercises"
                    : route.view === "exercise"
                      ? "exercise"
                      : "intro"
            }
          />
          <div ref={accountMenuRef} className="relative" data-tour="header-avatar">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload profile avatar image"
              onChange={(event) => {
                void handleFileSelect(event);
              }}
              className="sr-only"
            />
            <button
              ref={accountButtonRef}
              type="button"
              aria-label="Open account menu"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => {
                setAccountMenuOpen((open) => {
                  const next = !open;
                  if (!next) {
                    setAccountPanel("menu");
                    setAvatarError("");
                  }
                  return next;
                });
              }}
              className={`grid size-10 place-items-center overflow-hidden rounded-full border shadow-sm transition-all hover:scale-105 ${
                avatarUrl
                  ? "border-rule bg-surface-mid hover:border-vermilion"
                  : "border-vermilion/30 bg-vermilion-solid text-on-accent hover:border-vermilion"
              } ${accountMenuOpen ? "ring-2 ring-vermilion/50 ring-offset-2 ring-offset-paper" : ""}`}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="size-full object-cover" />
              ) : (
                <UserAvatarIcon size={20} />
              )}
            </button>
            {accountMenuOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-5.5rem)] w-[min(19rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-rule bg-sheet shadow-[0_18px_48px_-20px_rgba(0,0,0,.45)]">
                {accountPanel === "menu" ? (
                  <>
                    <div className="flex items-center gap-3 border-b border-rule/70 px-4 py-3.5">
                      <button
                        type="button"
                        aria-label={avatarUrl ? "Change profile avatar" : "Upload profile avatar"}
                        onClick={() => {
                          setAccountPanel("profile");
                          setAvatarError("");
                          fileInputRef.current?.click();
                        }}
                        className={`group relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border transition-colors ${
                          avatarUrl
                            ? "border-rule bg-surface-mid"
                            : "border-vermilion/30 bg-vermilion-solid text-on-accent"
                        }`}
                      >
                        {avatarUrl ? (
                          <img src={avatarUrl} alt="" className="size-full object-cover" />
                        ) : (
                          <UserAvatarIcon size={21} />
                        )}
                        <span className="absolute inset-0 grid place-items-center bg-black/50 text-[9px] font-semibold tracking-wider text-white uppercase opacity-0 transition-opacity group-hover:opacity-100">
                          Edit
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-muted">Signed in as</p>
                        <p className="mt-0.5 truncate text-sm font-semibold text-ink" title={email}>
                          {email}
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-1 p-2" role="menu" aria-label="Account options">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountPanel("profile");
                          setAvatarError("");
                        }}
                        className="flex min-h-12 items-center justify-between rounded-lg px-3 text-left text-sm font-semibold text-ink hover:bg-surface-hover"
                      >
                        My profile
                        <span className="text-xs font-normal text-muted">{xp} XP</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setAccountPanel("settings")}
                        className="flex min-h-12 items-center justify-between rounded-lg px-3 text-left text-sm font-semibold text-ink hover:bg-surface-hover"
                      >
                        Settings
                        <span className="text-xs font-normal text-muted">Appearance</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={onSignOut}
                        className="min-h-12 rounded-lg px-3 text-left text-sm font-semibold text-vermilion hover:bg-surface-hover"
                      >
                        Sign out
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-4">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountPanel("menu");
                        setAvatarError("");
                      }}
                      className="mb-4 text-xs font-semibold text-muted hover:text-vermilion"
                    >
                      ← Account menu
                    </button>
                    {accountPanel === "profile" ? (
                      <>
                        <h2 className="font-serif text-xl text-ink">My profile</h2>
                        <div className="mt-3 flex items-center gap-3.5 rounded-lg border border-rule/70 bg-paper p-3">
                          <div
                            className={`grid size-14 shrink-0 place-items-center overflow-hidden rounded-full border ${
                              avatarUrl
                                ? "border-rule bg-surface-mid"
                                : "border-vermilion/30 bg-vermilion-solid text-on-accent"
                            }`}
                          >
                            {avatarUrl ? (
                              <img src={avatarUrl} alt="Your avatar" className="size-full object-cover" />
                            ) : (
                              <UserAvatarIcon size={26} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={avatarUploading}
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex min-h-8 items-center rounded-md bg-vermilion-solid px-2.5 text-xs font-semibold text-on-accent transition-colors hover:bg-deep-red disabled:opacity-60"
                              >
                                {avatarUploading
                                  ? "Uploading…"
                                  : avatarUrl
                                    ? "Change photo"
                                    : "Upload photo"}
                              </button>
                              {avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAvatarError("");
                                    onAvatarChange(null);
                                  }}
                                  className="inline-flex min-h-8 items-center rounded-md border border-rule bg-sheet px-2.5 text-xs font-semibold text-muted transition-colors hover:border-vermilion hover:text-vermilion"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            <p className="mt-1.5 text-[11px] text-muted">
                              JPG, PNG or WebP · saved locally
                            </p>
                          </div>
                        </div>
                        {avatarError && (
                          <p role="alert" className="mt-2 text-xs font-medium text-vermilion">
                            {avatarError}
                          </p>
                        )}
                        <p className="mt-3 break-all text-sm text-muted">{email}</p>
                        <div className="mt-3 rounded-lg border border-rule/70 bg-paper px-3 py-3">
                          <p className="text-xs font-semibold text-muted">Experience points</p>
                          <p className="mt-1 font-mono text-lg font-semibold text-vermilion">
                            {xp} XP
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <h2 className="font-serif text-xl text-ink">Settings</h2>
                        <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-rule/70 bg-paper px-3 py-3">
                          <div>
                            <p className="text-sm font-semibold text-ink">Dark mode</p>
                            <p className="mt-1 text-xs text-muted">Adjust the page appearance</p>
                          </div>
                          <button
                            type="button"
                            aria-pressed={darkMode}
                            onClick={onToggleDark}
                            className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${darkMode ? "bg-vermilion-solid text-on-accent hover:bg-deep-red" : "border border-rule bg-sheet text-ink hover:border-vermilion hover:text-vermilion"}`}
                          >
                            {darkMode ? "On" : "Off"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

function Landing({ completed }: { completed: number }) {
  const rootRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const maxStageLessons = Math.max(...stages.map(getStageLessonCount));
  const products = [
    {
      category: "Data-rich dashboard",
      title: "A personal finance cockpit",
      description:
        "Turn spending data into a visual story with interactive category charts, cash-flow trends, savings goals, and a forecast users can explore.",
      features: ["Interactive charts", "Cash-flow trends", "Forecast views"],
    },
    {
      category: "Maps & timelines",
      title: "A trip-planning studio",
      description:
        "Make trip planning feel visual: explore places on a map, compare day plans side by side, and rearrange stops while routes update.",
      features: ["Map exploration", "Drag-and-drop days", "Live route updates"],
    },
    {
      category: "Creator experience",
      title: "An interactive creator portfolio",
      description:
        "Shape a distinctive portfolio with motion-rich case studies, visual project discovery, and a polished availability and booking flow.",
      features: ["Motion case studies", "Project discovery", "Booking flow"],
    },
  ];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const elements = root.querySelectorAll<HTMLElement>(".scroll-reveal");
    if (typeof IntersectionObserver === "undefined") {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main ref={rootRef} id="main" tabIndex={-1} className="dojo-dashboard-home animate-enter">
        <section
          className={`${shell} scroll-reveal dojo-home-hero relative isolate grid items-center gap-8 overflow-hidden pt-8 pb-12 sm:pt-20 sm:pb-20 lg:min-h-[680px] lg:grid-cols-[.88fr_1.12fr] lg:gap-[5.4%]`}
        >
          <motion.div
            className="relative z-10 py-2 sm:py-4 lg:py-8"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <p className={`${micro} mb-4 flex items-center gap-3 text-[10px] text-vermilion sm:mb-9 sm:text-xs`}>
              <span className="h-px w-6 bg-vermilion sm:w-7" /> A practice ground for React
            </p>
            <h1 className="dojo-hero-title font-serif text-[clamp(3rem,10.5vw,8.9rem)] leading-[.86] font-medium tracking-[-.085em]">
              The React
              <br />
              <em className="font-medium text-vermilion">Dojo.</em>
            </h1>
            <p className="mt-7 max-w-[360px] text-base leading-relaxed text-muted sm:mt-8 sm:text-lg">
              Learn React from first principles to expert engineering. Deep lessons, real React 19
              code, and steady mastery from white belt to black.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-8 sm:gap-5">
              <a href={curriculumRoute} className={cta}>
                {completed ? "Continue training" : "Enter the dojo"} <Glyph name="arrow" />
              </a>
              <span className={`${micro} text-muted`}>A–Z curriculum</span>
            </div>
            <div className="mt-9 grid grid-cols-3 gap-x-2 gap-y-3 border-t border-rule/80 pt-5 sm:mt-12 sm:flex sm:gap-x-8">
              {[
                [String(stages.length).padStart(2, "0"), "training stages"],
                [String(TOTAL_TOPICS).padStart(2, "0"), "focused topics"],
                [String(TOTAL_LESSONS), "step-by-step lessons"],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-serif text-2xl tracking-tight">{value}</p>
                  <p className={`${micro} mt-1 text-[9px] text-muted`}>{label}</p>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.figure
            className="dojo-art-plate relative z-10 min-w-0 border border-rule bg-frame p-2.5 sm:p-3"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.965, rotate: 1.2 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.12, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="dojo-art-window relative aspect-[1.22] overflow-hidden border border-frame-border">
              <FujiPrint />
              <span
                aria-hidden="true"
                lang="ja"
                className="absolute top-[7%] right-[7%] z-[3] border border-[#8d3a28] bg-[#f4e4c8cc] px-2 py-3 font-jp text-base font-semibold tracking-[.18em] text-[#802e21] [writing-mode:vertical-rl] sm:text-xl"
              >
                富士山
              </span>
            </div>
            <figcaption
              className={`${micro} flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 pt-2.5 text-frame-caption`}
            >
              <span>Plate 01 · Mount Fuji</span>
              <span>The ascent</span>
            </figcaption>
          </motion.figure>
        </section>
        <section className="scroll-reveal border-y border-rule bg-surface-lo">
          <div
            className={`${shell} grid gap-5 py-7 lg:grid-cols-[.42fr_1fr] lg:items-center lg:gap-10`}
          >
            <div>
              <p className={`${micro} text-vermilion`}>The belt path</p>
              <h2 className="mt-1 font-serif text-3xl tracking-[-.045em] sm:text-4xl">
                Six belts. {TOTAL_LESSONS} lessons.
              </h2>
            </div>
            <ol className="grid grid-cols-3 divide-x divide-rule border-x border-rule sm:grid-cols-6">
              {belts.map((belt, i) => (
                <li
                  key={belt.name}
                  className="flex min-w-0 flex-col items-center px-0.5 py-1 text-center"
                >
                  <Belt color={belt.color} compact />
                  <span className="text-xs font-semibold sm:text-sm">{belt.name}</span>
                  <span className={`${micro} mt-1 hidden text-muted sm:block`}>{pad(i + 1)}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section
          className={`${shell} scroll-reveal grid gap-5 py-11 md:grid-cols-3 md:gap-9 sm:py-14`}
        >
          {[
            [
              "01",
              "Learn the form",
              `Progress through ${stages.length} stages, ${TOTAL_TOPICS} topics, and ${TOTAL_LESSONS} dedicated lessons from JSX to Fiber, RSC, and TypeScript.`,
            ],
            [
              "02",
              "Three modes & Hinglish",
              "Study via Quick Understanding, Deep Learning, or Interview Mode with keyword highlights, Hinglish explanations, and real-life analogies.",
            ],
            [
              "03",
              "Unlock every belt",
              `Complete ${STAGE_UNLOCK_PERCENT}% of each round to unlock the next. Locked rounds show the remaining cumulative XP.`,
            ],
          ].map(([number, title, text]) => (
            <div key={number} className="scroll-reveal border-t border-rule pt-4">
              <p className={`${micro} text-vermilion`}>{number}</p>
              <h2 className="mt-2 font-serif text-2xl tracking-[-.035em]">{title}</h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </section>

        <section className="scroll-reveal border-y border-rule bg-surface-lo py-14 sm:py-20">
          <div className={shell}>
            <div className="mb-9 grid gap-4 sm:mb-12 md:grid-cols-[1fr_.7fr] md:items-end">
              <div>
                <p className={`${micro} text-vermilion`}>A path with purpose</p>
                <h2 className="mt-3 max-w-2xl font-serif text-4xl leading-[1.05] tracking-[-.055em] sm:text-5xl">
                  From your first component to production.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-muted sm:text-base">
                Each belt builds on the last. Learn the fundamentals, practice the patterns, then
                take on the internals and engineering decisions behind production React.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stages.map((stage, index) => (
                <article
                  key={stage.id}
                  className="scroll-reveal dojo-tilt-card flex min-h-[245px] flex-col border border-rule bg-sheet p-5 sm:p-6"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      lang="ja"
                      aria-label={`${stage.beltName} belt`}
                      className="grid size-11 place-items-center rounded-full border border-ink/15 font-jp text-lg font-semibold shadow-sm"
                      style={{
                        backgroundColor: stage.beltColor,
                        color: index === 0 ? "#514d41" : "#fff",
                      }}
                    >
                      {stage.kanji}
                    </span>
                    <span className={`${micro} text-muted`}>{stage.levelLabel}</span>
                  </div>
                  <h3 className="mt-5 font-serif text-2xl tracking-[-.04em]">{stage.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{stage.intro}</p>
                  <div className="mt-auto flex items-center gap-5 border-t border-rule/70 pt-4 text-xs text-muted">
                    <span>
                      <strong className="text-ink">{stage.topics.length}</strong> topics
                    </span>
                    <span>
                      <strong className="text-ink">{getStageLessonCount(stage)}</strong> lessons
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1.5 font-semibold text-ink/85">
                      <span
                        aria-hidden="true"
                        className="size-2.5 rounded-full border border-ink/20"
                        style={{ backgroundColor: stage.beltColor }}
                      />
                      {stage.beltName} belt
                    </span>
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-12 grid gap-7 rounded-2xl border border-obsidian-rule bg-obsidian p-5 text-on-obsidian sm:p-8 lg:grid-cols-[.7fr_1.3fr] lg:items-center">
              <div className="scroll-reveal">
                <p className={`${micro} text-[#e9a47d]`}>The climb, in 3D</p>
                <h3 className="mt-3 font-serif text-3xl leading-tight tracking-[-.045em] sm:text-4xl">
                  Every stage adds a new layer.
                </h3>
                <p className="mt-3 max-w-sm text-sm leading-6 text-obsidian-muted">
                  Compare lesson counts across the belt path. The chart is a visual guide to the
                  depth of each stage, not a measure of difficulty.
                </p>
              </div>
              <div
                className="scroll-reveal journey-graph"
                role="img"
                aria-label={`Three-dimensional bar chart showing lessons per stage: ${stages.map((stage) => `${stage.shortName}, ${getStageLessonCount(stage)} lessons`).join("; ")}`}
              >
                {stages.map((stage, index) => {
                  const count = getStageLessonCount(stage);
                  const height = 42 + Math.round((count / maxStageLessons) * 112);
                  return (
                    <div className="journey-graph__column" key={stage.id}>
                      <div
                        className="journey-graph__bar"
                        style={
                          {
                            height: `${height}px`,
                            backgroundColor: stage.beltColor,
                            "--bar-share": count / maxStageLessons,
                            "--bar-ink": index === 0 ? "#232823" : "#fff",
                          } as CSSProperties
                        }
                      >
                        <span>{count}</span>
                      </div>
                      <span className="journey-graph__label">{stage.shortName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-8 flex justify-center">
              <a href={curriculumRoute} className={cta}>
                Explore the curriculum <Glyph name="arrow" />
              </a>
            </div>
          </div>
        </section>

        <section className={`${shell} scroll-reveal py-14 sm:py-20`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
            <div>
              <p className={`${micro} text-vermilion`}>Real products, made by you</p>
              <h2 className="mt-3 font-serif text-4xl tracking-[-.055em] sm:text-5xl">
                Products you can create.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted sm:text-base">
              After learning these concepts, turn them into useful products people can actually use:
              a task manager, live dashboard, or online storefront.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {products.map((product, index) => (
              <article
                key={product.title}
                className="scroll-reveal dojo-tilt-card flex min-h-[310px] flex-col border border-rule bg-sheet p-5 sm:p-6"
                style={{ transitionDelay: `${index * 80}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`${micro} text-vermilion`}>Product 0{index + 1}</span>
                  <span className="text-xs font-semibold text-muted">{product.category}</span>
                </div>
                <h3 className="mt-6 font-serif text-2xl leading-tight tracking-[-.04em]">
                  {product.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted">{product.description}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {product.features.map((feature) => (
                    <span
                      key={feature}
                      className="rounded-full border border-rule px-2.5 py-1 text-[11px] text-muted"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={`${shell} scroll-reveal py-10 sm:py-16`}>
          <PricingOfferCard
            onOpen={() => {
              window.location.hash = pricingRoute;
            }}
          />
        </section>

        <section className="scroll-reveal border-y border-obsidian-rule bg-obsidian py-14 text-on-obsidian sm:py-20">
          <div className={shell}>
            <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-end">
              <div>
                <p className={`${micro} text-[#e9a47d]`}>Learn at your depth</p>
                <h2 className="mt-3 font-serif text-4xl leading-[1.05] tracking-[-.055em] sm:text-5xl">
                  One topic.
                  <br />
                  Three ways in.
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  [
                    "01",
                    "Quick understanding",
                    "Get the core idea, why it matters, and a small example to make it stick.",
                  ],
                  [
                    "02",
                    "Deep learning",
                    "Follow the internals, edge cases, best practices, and real-world trade-offs.",
                  ],
                  [
                    "03",
                    "Interview mode",
                    "Review concise questions and answers that help you explain what you know.",
                  ],
                ].map(([number, title, description]) => (
                  <article key={number} className="scroll-reveal border-t border-obsidian-rule pt-4">
                    <p className={`${micro} text-[#e9a47d]`}>{number}</p>
                    <h3 className="mt-3 font-serif text-xl">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-obsidian-muted">{description}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-obsidian-rule pt-7">
              <p className="max-w-xl text-sm leading-6 text-obsidian-muted">
                Save your progress, collect XP, and move through the belt path at a pace that works
                for you.
              </p>
              <a
                href={curriculumRoute}
                className="inline-flex min-h-12 items-center gap-4 bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
              >
                {completed ? "Pick up where you left off" : "Start your first lesson"}
                <Glyph name="arrow" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}

function Rank({
  xp,
  done,
  bookmarksCount,
  resume,
  notice,
}: {
  xp: number;
  done: number;
  bookmarksCount: number;
  resume: () => void;
  notice: string;
}) {
  const rank = belts.reduce((index, belt, i) => (xp >= belt.threshold ? i : index), 0);
  const current = belts[rank];
  const next = belts[rank + 1];
  const goal = next?.threshold ?? TOTAL_LESSONS * XP_PER_LESSON;
  const progress = Math.min(
    100,
    Math.round(((xp - current.threshold) / Math.max(1, goal - current.threshold)) * 100),
  );

  return (
    <aside
      aria-label="Training progress"
      data-tour="curriculum-rank"
      className="self-start border border-rule bg-sheet p-5 sm:p-6 lg:sticky lg:top-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`${micro} text-vermilion`}>Your rank</p>
          <h2 className="mt-1 font-serif text-3xl tracking-[-.045em]">{current.name} belt</h2>
        </div>
        <Belt color={current.color} />
      </div>
      <div className="mt-5 flex justify-between gap-3 text-sm">
        <strong>{xp} XP</strong>
        <span className="text-muted">
          {done} / {TOTAL_LESSONS} lessons
        </span>
      </div>
      <div
        className="mt-2 h-2 rounded-sm bg-surface-hi"
        role="progressbar"
        aria-label={next ? `Progress to ${next.name} belt` : "Progress through the final belt"}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-sm bg-vermilion-solid transition-[width] duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-muted">
        {next
          ? `${goal - xp} XP to ${next.name} belt`
          : xp < goal
            ? `${goal - xp} XP to finish the curriculum`
            : "All lessons complete"}
      </p>
      <button className={`${cta} mt-5 w-full justify-between`} onClick={resume}>
        {done === TOTAL_LESSONS
          ? "Review lessons"
          : done
            ? "Continue training"
            : "Start first lesson"}
        <Glyph name="arrow" />
      </button>
      <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 text-xs text-muted">
        <span>{bookmarksCount} bookmarked</span>
        <span>
          {TOTAL_TOPICS} topics · {stages.length} paths
        </span>
      </div>
      <p role="status" className="mt-2 text-xs text-muted">
        {notice || "Progress saved locally in this browser."}
      </p>
    </aside>
  );
}

function LockedStageDialog({
  stageIndex,
  completed,
  onClose,
}: {
  stageIndex: number;
  completed: Set<string>;
  onClose: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const requirement = getFirstLockedRequirement(stageIndex, completed);
  const targetStage = stages[stageIndex];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!requirement || !targetStage) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === overlayRef.current) onClose();
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="locked-stage-title"
        aria-describedby="locked-stage-description"
        className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto border border-rule bg-paper p-5 shadow-xl sm:p-9"
      >
        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-8 place-items-center text-muted hover:text-vermilion"
        >
          <Glyph name="close" size={18} />
        </button>

        <p className={`${micro} text-vermilion`}>Round locked</p>
        <h2
          id="locked-stage-title"
          className="mt-2 font-serif text-3xl tracking-[-.05em] sm:text-4xl"
        >
          Complete the previous round
        </h2>
        <p id="locked-stage-description" className="mt-3 text-sm leading-relaxed text-muted">
          Reach {STAGE_UNLOCK_PERCENT}% completion in Stage{" "}
          {pad(requirement.blockingStageIndex + 1)} ({requirement.blockingStage.shortName}) to
          unlock {targetStage.shortName}.
        </p>

        <div className="mt-5 border border-rule bg-sheet p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-ink">
              {requirement.blockingStage.shortName}
            </span>
            <span className="font-mono text-xs text-muted">
              {requirement.pct}% / {STAGE_UNLOCK_PERCENT}% needed
            </span>
          </div>
          <div
            className="relative mt-2 h-2 overflow-hidden rounded-sm bg-surface-hi"
            role="progressbar"
            aria-label={`${requirement.blockingStage.name} progress toward unlock`}
            aria-valuenow={requirement.pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* unlock threshold marker */}
            <span
              className="absolute top-0 bottom-0 w-px bg-ink/30"
              style={{ left: `${STAGE_UNLOCK_PERCENT}%` }}
            />
            <div
              className="h-full rounded-sm bg-vermilion-solid transition-[width] duration-500"
              style={{ width: `${requirement.pct}%` }}
            />
          </div>
          {requirement.unlockRemaining > 0 && (
            <p className="mt-2 text-xs text-muted">
              {requirement.unlockRemaining} more{" "}
              {requirement.unlockRemaining === 1 ? "lesson" : "lessons"} to unlock{" "}
              {targetStage.shortName}.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            window.location.hash = pricingRoute;
          }}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
        >
          <span className="line-through opacity-75">₹499</span>
          <span>Unlock for ₹X9 · Reveal offer →</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-sm border border-rule bg-sheet px-4 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
        >
          Back to rounds
        </button>
      </section>
    </div>,
    document.body,
  );
}

type FilterMode = "all" | "incomplete" | "completed" | "bookmarked";

function Training({
  completed,
  bookmarked,
  exerciseXp,
  unlockAll,
  stage,
  setStage,
  onLockedStage,
  expandedTopics,
  toggleTopic,
  openLesson,
  onToggleBookmark,
  resume,
  notice,
}: {
  completed: Set<string>;
  bookmarked: Set<string>;
  exerciseXp: number;
  unlockAll: boolean;
  stage: number;
  setStage: (index: number) => void;
  onLockedStage: (index: number) => void;
  expandedTopics: Set<string>;
  toggleTopic: (id: string) => void;
  openLesson: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  resume: () => void;
  notice: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");

  const isFiltering = query.trim().length > 0 || filter !== "all";

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return flatLessons.filter((entry) => {
      if (filter === "completed" && !completed.has(entry.lesson.id)) return false;
      if (filter === "incomplete" && completed.has(entry.lesson.id)) return false;
      if (filter === "bookmarked" && !bookmarked.has(entry.lesson.id)) return false;
      if (!q) return true;
      return (
        entry.lesson.title.toLowerCase().includes(q) ||
        entry.lesson.summary.toLowerCase().includes(q) ||
        entry.topic.title.toLowerCase().includes(q) ||
        entry.stage.name.toLowerCase().includes(q) ||
        entry.lesson.level.toLowerCase().includes(q)
      );
    });
  }, [query, filter, completed, bookmarked]);

  return (
    <main
      id="main"
      tabIndex={-1}
      className={`${shell} animate-enter curriculum-tinted pt-10 pb-16 sm:pt-14`}
    >
      <div className="relative overflow-hidden border-b border-rule pb-7 sm:pb-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[6%] bottom-[-63%] hidden aspect-square w-72 rounded-full border-[30px] border-vermilion/10 sm:block"
        />
        <p className={`${micro} text-vermilion`}>Training hall / Curriculum</p>
        <h1 className="mt-3 font-serif text-[clamp(2.5rem,9.5vw,7rem)] leading-[.94] font-medium tracking-[-.078em]">
          The belt path.
        </h1>
        <p className="mt-4 max-w-[560px] text-base leading-relaxed text-muted sm:text-lg">
          {stages.length} learning paths, {TOTAL_TOPICS} topics, and {TOTAL_LESSONS} lessons. Expand
          any path, open a lesson for Quick or Deep study, and track your mastery to Black belt.
        </p>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-9">
        <div className="lg:order-2">
          <Rank
            xp={completed.size * XP_PER_LESSON + exerciseXp}
            done={completed.size}
            bookmarksCount={bookmarked.size}
            resume={resume}
            notice={notice}
          />
        </div>

        <div className="min-w-0 lg:order-1">
          {/* Search & Filter bar styled natively with Dojo borders & typography */}
          <div
            data-tour="curriculum-search"
            className="mb-5 space-y-3 border border-rule bg-sheet p-3.5 sm:p-4"
          >
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-muted">
                <Glyph name="search" size={16} />
              </span>
              <input
                type="text"
                role="searchbox"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search curriculum lessons and topics"
                placeholder={`Search all ${TOTAL_LESSONS} lessons, hooks, internals, patterns…`}
                className="min-h-10 w-full rounded-sm border border-rule bg-paper py-1.5 pr-9 pl-9 text-sm text-ink placeholder:text-muted/80"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 grid size-7 place-items-center text-muted hover:text-vermilion"
                >
                  <Glyph name="close" size={15} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter lessons">
                {(
                  [
                    ["all", "All"],
                    ["incomplete", "To learn"],
                    ["completed", "Completed"],
                    ["bookmarked", `Bookmarked (${bookmarked.size})`],
                  ] as [FilterMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilter(mode)}
                    aria-pressed={filter === mode}
                    className={`min-h-8 rounded-sm border px-2.5 font-mono text-[11px] font-medium tracking-[.1em] uppercase transition-colors ${
                      filter === mode
                        ? "border-vermilion-solid bg-vermilion-solid text-on-accent"
                        : "border-rule bg-paper text-muted hover:border-vermilion hover:text-vermilion"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {isFiltering && (
                <span className="font-mono text-[11px] text-muted">
                  {filteredResults.length} {filteredResults.length === 1 ? "lesson" : "lessons"}
                </span>
              )}
            </div>
          </div>

          {isFiltering ? (
            <div className="border-y border-rule">
              {filteredResults.length === 0 ? (
                <div className="bg-sheet px-5 py-10 text-center">
                  <p className="font-serif text-2xl tracking-[-.03em]">No matching lessons</p>
                  <p className="mt-1 text-sm text-muted">
                    Try a different keyword or reset the filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setFilter("all");
                    }}
                    className="mt-4 inline-flex min-h-10 items-center rounded-sm border border-rule bg-paper px-4 text-sm font-bold hover:border-vermilion hover:text-vermilion"
                  >
                    Reset search
                  </button>
                </div>
              ) : (
                <ol className="divide-y divide-rule">
                  {filteredResults.map((entry) => {
                    const finished = completed.has(entry.lesson.id);
                    const saved = bookmarked.has(entry.lesson.id);
                    const unlocked = unlockAll || isStageUnlocked(entry.stageIndex, completed);
                    const req = unlocked
                      ? null
                      : getFirstLockedRequirement(entry.stageIndex, completed);
                    return (
                      <li
                        key={entry.lesson.id}
                        className={`flex items-center ${unlocked ? "bg-sheet" : "bg-surface-lo/65"}`}
                      >
                        <button
                          type="button"
                          onClick={() => openLesson(entry.lesson.id)}
                          className={`group flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left sm:px-4 ${
                            unlocked ? "hover:bg-surface-hover" : "cursor-not-allowed opacity-80"
                          }`}
                        >
                          <span
                            lang="ja"
                            aria-hidden="true"
                            className={`grid size-9 shrink-0 place-items-center rounded-sm border border-rule bg-surface-mid font-jp text-sm ${
                              unlocked ? "text-vermilion" : "text-muted"
                            }`}
                          >
                            {!unlocked ? (
                              <Glyph name="lock" size={14} />
                            ) : finished ? (
                              "✓"
                            ) : (
                              entry.stage.kanji
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`${micro} block truncate text-[11px] text-muted`}>
                              {entry.stage.shortName} · {entry.topic.title}
                              {!unlocked && req && (
                                <span className="ml-1.5 normal-case tracking-normal text-vermilion">
                                  · Locked (complete {req.unlockRemaining} more in{" "}
                                  {req.blockingStage.shortName})
                                </span>
                              )}
                            </span>
                            <span
                              className={`mt-0.5 block truncate text-sm font-bold sm:text-base ${
                                unlocked ? "text-ink group-hover:text-vermilion" : "text-muted"
                              }`}
                            >
                              {entry.lesson.title}
                            </span>
                          </span>
                          <span
                            className={`${micro} hidden shrink-0 text-[11px] text-vermilion sm:inline`}
                          >
                            {!unlocked ? "Locked" : finished ? "Done" : entry.lesson.readTime}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={
                            saved
                              ? `Remove bookmark for ${entry.lesson.title}`
                              : `Bookmark ${entry.lesson.title}`
                          }
                          onClick={() => onToggleBookmark(entry.lesson.id)}
                          className={`grid size-11 shrink-0 place-items-center hover:text-vermilion ${
                            saved ? "text-vermilion" : "text-muted/60"
                          }`}
                        >
                          <Glyph name={saved ? "bookmarkFilled" : "bookmark"} size={16} />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          ) : (
            <ol data-tour="curriculum-stages" className="divide-y divide-rule border-y border-rule">
              {stages.map((item, i) => {
                const stageCount = getStageLessonCount(item);
                const stageProg = getStageProgress(i, completed);
                const doneInStage = stageProg.done;
                const unlocked = unlockAll || isStageUnlocked(i, completed);
                const prevIndex = i - 1;
                const prevStage = prevIndex >= 0 ? stages[prevIndex] : null;
                const prevUnlocked =
                  prevIndex < 0 ? true : unlockAll || isStageUnlocked(prevIndex, completed);
                const prevProg = prevIndex >= 0 ? getStageProgress(prevIndex, completed) : null;
                // Unlocked stages show their own completion %.
                // Locked stages ONLY show unlock progress when their immediate predecessor is unlocked
                // (so progress in Stage 2 never leaks into locked Stage 4/5/6).
                const showPredecessorProgress = !unlocked && prevUnlocked && Boolean(prevProg);
                const displayPct = unlocked
                  ? stageProg.pct
                  : showPredecessorProgress && prevProg
                    ? prevProg.pct
                    : 0;
                const expanded = unlocked && stage === i;
                return (
                  <li
                    key={item.id}
                    className={expanded ? "bg-sheet" : !unlocked ? "bg-surface-lo/55" : undefined}
                  >
                    <h2>
                      <button
                        type="button"
                        aria-expanded={unlocked ? expanded : undefined}
                        aria-controls={unlocked ? `stage-${i}` : undefined}
                        onClick={() => {
                          if (!unlocked) {
                            onLockedStage(i);
                            return;
                          }
                          setStage(expanded ? -1 : i);
                        }}
                        className="group grid min-h-[90px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 text-left sm:gap-4 sm:px-4"
                      >
                        <span
                          aria-hidden="true"
                          lang="ja"
                          className={`grid size-11 place-items-center rounded-sm border border-rule font-jp text-xl sm:size-13 ${
                            unlocked ? "bg-surface-mid text-vermilion" : "bg-surface-hi text-muted"
                          }`}
                        >
                          {unlocked ? item.kanji : <Glyph name="lock" size={20} />}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`${micro} flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted`}
                          >
                            <span>
                              Stage {pad(i + 1)}{" "}
                              <span className="ml-1 normal-case tracking-normal">
                                · {doneInStage}/{stageCount} lessons · {item.topics.length} topics
                              </span>
                            </span>
                            {unlocked ? (
                              <span className="rounded-[2px] border border-positive-soft/35 bg-positive-soft/12 px-1.5 py-[1px] font-mono text-[10px] font-semibold tracking-[.1em] text-positive">
                                {stageProg.complete ? "Complete" : "Unlocked"}
                              </span>
                            ) : (
                              <span className="rounded-[2px] border border-rule bg-surface-hi px-1.5 py-[1px] font-mono text-[10px] font-semibold tracking-[.1em] text-muted">
                                Locked
                              </span>
                            )}
                          </span>
                          <span
                            className={`mt-0.5 block font-serif text-[1.42rem] leading-tight tracking-[-.04em] sm:text-[1.7rem] ${
                              unlocked ? "text-ink group-hover:text-vermilion" : "text-muted"
                            }`}
                          >
                            {item.name}
                          </span>
                          {/* Per-section progress bar */}
                          <span className="mt-2 flex max-w-md items-center gap-2.5">
                            <span
                              className="relative h-1.5 flex-1 overflow-hidden rounded-sm bg-surface-hi"
                              role="progressbar"
                              aria-label={`${item.name} ${unlocked ? "completion" : "unlock progress"}`}
                              aria-valuenow={displayPct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              {/* threshold marker at 80% — only shown on locked stages */}
                              {!unlocked && (
                                <span
                                  className="absolute top-0 bottom-0 w-px bg-ink/25"
                                  style={{ left: `${STAGE_UNLOCK_PERCENT}%` }}
                                />
                              )}
                              <span
                                className={`block h-full rounded-sm transition-[width] duration-500 ${
                                  unlocked ? "bg-vermilion-solid" : "bg-muted/60"
                                }`}
                                style={{ width: `${displayPct}%` }}
                              />
                            </span>
                            <span className="font-mono text-[10px] text-muted">{displayPct}%</span>
                          </span>
                          {!unlocked && prevStage && (
                            <span className="mt-1.5 block text-xs text-muted">
                              {showPredecessorProgress && prevProg
                                ? `${prevProg.unlockRemaining} more ${prevProg.unlockRemaining === 1 ? "lesson" : "lessons"} in ${prevStage.shortName} to reach ${STAGE_UNLOCK_PERCENT}%`
                                : `Complete ${prevStage.shortName} first to start unlocking ${item.shortName}`}
                            </span>
                          )}
                        </span>
                        <span
                          className={`transition-transform ${
                            !unlocked
                              ? "text-muted"
                              : expanded
                                ? "rotate-180 text-vermilion"
                                : "text-vermilion"
                          }`}
                        >
                          <Glyph name={unlocked ? "down" : "lock"} size={unlocked ? 20 : 18} />
                        </span>
                      </button>
                    </h2>
                    <div id={`stage-${i}`} hidden={!expanded} className="px-3 pb-4 sm:px-4">
                      <p className="mb-4 text-sm leading-relaxed text-muted sm:pl-[68px]">
                        {item.intro}
                      </p>
                      <div className="divide-y divide-rule border-t border-rule sm:ml-[68px]">
                        {item.topics.map((topic, ti) => {
                          const topicOpen = expandedTopics.has(topic.id);
                          const topicDone = topic.lessons.filter((l) => completed.has(l.id)).length;
                          return (
                            <div key={topic.id}>
                              <h3>
                                <button
                                  type="button"
                                  aria-expanded={topicOpen}
                                  aria-controls={`topic-${topic.id}`}
                                  onClick={() => toggleTopic(topic.id)}
                                  className="group flex min-h-14 w-full items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors hover:bg-surface-hover"
                                >
                                  <span className="min-w-0">
                                    <span className={`${micro} block text-[11px] text-vermilion`}>
                                      Topic {i + 1}.{ti + 1} · {topicDone}/{topic.lessons.length}
                                    </span>
                                    <span className="block font-serif text-lg tracking-[-.025em] text-ink group-hover:text-vermilion sm:text-xl">
                                      {topic.title}
                                    </span>
                                  </span>
                                  <span
                                    className={`text-muted transition-transform group-hover:text-vermilion ${
                                      topicOpen ? "rotate-180" : ""
                                    }`}
                                  >
                                    <Glyph name="down" size={17} />
                                  </span>
                                </button>
                              </h3>
                              <div id={`topic-${topic.id}`} hidden={!topicOpen} className="pb-2">
                                <p className="px-2 pb-2 text-xs leading-relaxed text-muted">
                                  {topic.summary}
                                </p>
                                <ol className="divide-y divide-rule/70 border-t border-rule/70 bg-paper/55">
                                  {topic.lessons.map((lesson, li) => {
                                    const finished = completed.has(lesson.id);
                                    const saved = bookmarked.has(lesson.id);
                                    return (
                                      <li key={lesson.id} className="flex items-center">
                                        <button
                                          type="button"
                                          onClick={() => openLesson(lesson.id)}
                                          className="group flex min-h-12 min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-hover"
                                        >
                                          <span className="w-6 shrink-0 font-mono text-xs text-muted">
                                            {finished ? (
                                              <span className="text-vermilion">
                                                <Glyph name="check" size={15} />
                                              </span>
                                            ) : (
                                              pad(li + 1)
                                            )}
                                          </span>
                                          <span className="min-w-0 flex-1">
                                            <span className="block font-semibold text-ink group-hover:text-vermilion">
                                              {lesson.title}
                                              {finished && (
                                                <span className="sr-only"> (complete)</span>
                                              )}
                                            </span>
                                            <span className="hidden truncate text-xs text-muted sm:block">
                                              {lesson.summary}
                                            </span>
                                          </span>
                                          <span
                                            className={`${micro} shrink-0 text-[11px] text-vermilion`}
                                          >
                                            {finished ? "Done" : "+25 XP"}
                                          </span>
                                          <Glyph name="diagonal" size={14} />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={
                                            saved
                                              ? `Remove bookmark for ${lesson.title}`
                                              : `Bookmark ${lesson.title}`
                                          }
                                          onClick={() => onToggleBookmark(lesson.id)}
                                          className={`grid size-10 shrink-0 place-items-center hover:text-vermilion ${
                                            saved ? "text-vermilion" : "text-muted/50"
                                          }`}
                                        >
                                          <Glyph
                                            name={saved ? "bookmarkFilled" : "bookmark"}
                                            size={15}
                                          />
                                        </button>
                                      </li>
                                    );
                                  })}
                                </ol>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <details className="mt-7 border-y border-rule">
            <summary className="group flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2 font-serif text-2xl tracking-[-.03em] [&::-webkit-details-marker]:hidden">
              Capstone & practice projects
              <span className="text-vermilion transition-transform group-open:rotate-180">
                <Glyph name="down" />
              </span>
            </summary>
            <ol className="grid gap-4 pb-5 sm:grid-cols-2">
              {builds.map((project, i) => (
                <li key={project.id} className="border-t border-rule pt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold">
                      <span className={`${micro} mr-2 text-vermilion`}>{pad(i + 1)}</span>
                      {project.title}
                    </h3>
                    <span className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">
                      {project.difficulty}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{project.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-vermilion">
                    {project.skills.join(" · ")}
                  </p>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>
    </main>
  );
}

export default function Dojo({
  user,
  initialProgress,
  onSignOut,
}: {
  user: SessionUser;
  initialProgress: ProgressPayload;
  onSignOut: () => Promise<void>;
}) {
  const hasFullAccess = isAdminFreeUser(user.email);
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  const [completed, setCompleted] = useState<Set<string>>(() =>
    knownLessons(initialProgress.completedLessonIds),
  );
  const [bookmarked, setBookmarked] = useState<Set<string>>(() =>
    knownLessons(initialProgress.bookmarkedLessonIds),
  );
  const [solvedExercises, setSolvedExercises] = useState<Set<string>>(() => loadSolvedExercises());
  const exerciseXp = useMemo(() => calculateExerciseXp(solvedExercises), [solvedExercises]);
  const totalXp = completed.size * XP_PER_LESSON + exerciseXp;

  const markExerciseSolved = useCallback((questionId: string, difficulty: Difficulty): boolean => {
    let wasNew = false;
    setSolvedExercises((prev) => {
      if (prev.has(questionId)) return prev;
      wasNew = true;
      const next = new Set(prev);
      next.add(questionId);
      saveSolvedExercises(next);
      return next;
    });
    if (wasNew) {
      setNotice(`+${getExerciseXp(difficulty)} XP · Exercise ${questionId} solved!`);
    }
    return wasNew;
  }, []);

  const [depth, setDepth] = useState<DepthMode>(() => initialProgress.depth);
  const { language, setLanguage } = useLanguage();
  useEffect(() => {
    setLanguage(initialProgress.language);
  }, [initialProgress.language, setLanguage]);
  const [stage, setStage] = useState(0);
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(
    () => new Set([stages[0].topics[0].id]),
  );
  const [notice, setNotice] = useState("");
  const [lockedStageIndex, setLockedStageIndex] = useState<number | null>(null);
  const [lockedExercise, setLockedExercise] = useState<ExerciseQuestion | null>(null);
  const closeLockedStageDialog = useCallback(() => setLockedStageIndex(null), []);
  const skipSave = useRef(true);

  // Avatar image — persisted per user in localStorage
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => loadStoredAvatar(user.id));

  const handleAvatarChange = (next: string | null) => {
    setAvatarUrl(next);
    try {
      const key = getAvatarStorageKey(user.id);
      if (next) localStorage.setItem(key, next);
      else localStorage.removeItem(key);
    } catch {
      setNotice("Could not save avatar image in browser storage.");
    }
  };

  // Dark mode — persisted in localStorage
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("dojo-dark") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("dojo-dark", String(darkMode));
    } catch {
      /* noop */
    }
  }, [darkMode]);

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const handle = window.setTimeout(() => {
      void saveProgress({
        completedLessonIds: [...completed],
        bookmarkedLessonIds: [...bookmarked],
        depth,
        language,
      }).catch(() => {
        setNotice("Could not save progress. Check your connection.");
      });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [completed, bookmarked, depth, language]);

  // Apply belt tint ONLY on the curriculum section via a data attribute on <html>
  // that CSS scopes to [data-belt] .curriculum-tinted
  useEffect(() => {
    const rank = belts.reduce((idx, _belt, i) => (totalXp >= belts[i].threshold ? i : idx), 0);
    document.documentElement.setAttribute("data-belt", String(rank));
    return () => {
      document.documentElement.removeAttribute("data-belt");
    };
  }, [totalXp]);

  useEffect(() => {
    const onHash = () => {
      const next = parseRoute(window.location.hash);
      if (next.view === "lesson") {
        const entry = lessonById.get(next.id);
        if (entry && !hasFullAccess && !isStageUnlocked(entry.stageIndex, completed)) {
          const req = getFirstLockedRequirement(entry.stageIndex, completed);
          setLockedStageIndex(entry.stageIndex);
          setStage(req ? req.blockingStageIndex : 0);
          window.location.hash = curriculumRoute;
          return;
        }
        if (entry) {
          setStage(entry.stageIndex);
          setExpandedTopics((prev) => {
            const copy = new Set(prev);
            copy.add(entry.topic.id);
            return copy;
          });
        }
      }
      setRoute(next);
      window.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [completed, hasFullAccess]);

  // Also guard initial direct hash load into a locked lesson
  useEffect(() => {
    if (route.view === "lesson") {
      const entry = lessonById.get(route.id);
      if (entry && !hasFullAccess && !isStageUnlocked(entry.stageIndex, completed)) {
        const req = getFirstLockedRequirement(entry.stageIndex, completed);
        setLockedStageIndex(entry.stageIndex);
        setStage(req ? req.blockingStageIndex : 0);
        window.location.hash = curriculumRoute;
        setRoute({ view: "curriculum" });
      }
    }
  }, [route, completed, hasFullAccess]);

  useEffect(() => {
    if (route.view === "lesson") {
      const entry = lessonById.get(route.id);
      document.title = entry ? `${entry.lesson.title} — React Dojo` : "Curriculum — React Dojo";
    } else if (route.view === "curriculum") {
      document.title = "Curriculum — React Dojo";
    } else if (route.view === "exercises") {
      document.title = "Coding Exercises — React Dojo";
    } else if (route.view === "exercise") {
      const ex = exerciseById.get(route.id);
      document.title = ex ? `${ex.question.title} — Compiler · React Dojo` : "Coding Exercises — React Dojo";
    } else if (route.view === "pricing") {
      document.title = "Pricing & Offer — React Dojo";
    } else {
      document.title = "React Dojo — Complete A–Z React Learning Platform";
    }
  }, [route]);

  const openLesson = (id: string) => {
    const entry = lessonById.get(id);
    if (!entry) return;
    if (!hasFullAccess && !isStageUnlocked(entry.stageIndex, completed)) {
      setLockedStageIndex(entry.stageIndex);
      return;
    }
    window.location.hash = `#/lesson/${encodeURIComponent(id)}`;
  };

  const backToCurriculum = (targetStage?: number) => {
    if (typeof targetStage === "number" && (hasFullAccess || isStageUnlocked(targetStage, completed))) {
      setStage(targetStage);
    }
    window.location.hash = curriculumRoute;
  };

  const handleSetStage = (index: number) => {
    if (index >= 0 && !hasFullAccess && !isStageUnlocked(index, completed)) {
      setLockedStageIndex(index);
      return;
    }
    setStage(index);
    if (index >= 0) {
      const firstTopicId = stages[index]?.topics[0]?.id;
      if (firstTopicId) {
        setExpandedTopics((prev) => {
          if (prev.has(firstTopicId)) return prev;
          const copy = new Set(prev);
          copy.add(firstTopicId);
          return copy;
        });
      }
    }
  };

  const toggleTopic = (id: string) => {
    setExpandedTopics((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });
  };

  const toggleComplete = (id: string) => {
    setCompleted((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
        setNotice("Lesson unmarked.");
      } else {
        copy.add(id);
        const xp = copy.size * XP_PER_LESSON;
        const earnedBelt = belts.find((b) => b.threshold === xp);
        const entry = lessonById.get(id);
        const nextStageIndex = entry ? entry.stageIndex + 1 : stages.length;
        const unlockedNextStage =
          entry &&
          nextStageIndex < stages.length &&
          !isStageUnlocked(nextStageIndex, prev) &&
          isStageUnlocked(nextStageIndex, copy)
            ? stages[nextStageIndex]
            : null;
        if (unlockedNextStage && entry) {
          setStage(entry.stageIndex + 1);
          const nextFirstTopic = unlockedNextStage.topics[0]?.id;
          if (nextFirstTopic) {
            setExpandedTopics((t) => {
              const tc = new Set(t);
              tc.add(nextFirstTopic);
              return tc;
            });
          }
          setNotice(`+${XP_PER_LESSON} XP · ${unlockedNextStage.name} unlocked!`);
        } else {
          setNotice(
            earnedBelt
              ? `+${XP_PER_LESSON} XP · ${earnedBelt.name} belt earned!`
              : copy.size === TOTAL_LESSONS
                ? `All ${TOTAL_LESSONS} lessons complete!`
                : `+${XP_PER_LESSON} XP · Lesson complete`,
          );
        }
      }
      return copy;
    });
  };

  const toggleBookmark = (id: string) => {
    setBookmarked((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });
  };

  const handleDepthChange = (mode: DepthMode) => {
    setDepth(mode);
  };

  const handleLanguageChange = (mode: LanguageMode) => {
    setLanguage(mode);
  };

  const resume = () => {
    const nextIncomplete = flatLessons.find(
      (item) =>
        !completed.has(item.lesson.id) &&
        (hasFullAccess || isStageUnlocked(item.stageIndex, completed)),
    );
    openLesson(nextIncomplete ? nextIncomplete.lesson.id : flatLessons[0].lesson.id);
  };

  // Guard direct hash load into a locked paid (Medium/Hard) exercise
  useEffect(() => {
    if (route.view === "exercise" && !hasFullAccess) {
      const entry = exerciseById.get(route.id);
      if (entry && !isExerciseFree(entry.question.difficulty)) {
        setLockedExercise(entry.question);
        window.location.hash = exercisesRoute;
        setRoute({ view: "exercises" });
      }
    }
  }, [route, hasFullAccess]);

  const activeLesson = route.view === "lesson" ? (lessonById.get(route.id) ?? null) : null;
  const activeUnlocked = activeLesson
    ? hasFullAccess || isStageUnlocked(activeLesson.stageIndex, completed)
    : false;
  const activeExercise = route.view === "exercise" ? (exerciseById.get(route.id) ?? null) : null;
  const activeExerciseAllowed = activeExercise
    ? hasFullAccess || isExerciseFree(activeExercise.question.difficulty)
    : false;
  const inLearning = route.view !== "home";

  const openExercise = (id: string) => {
    const entry = exerciseById.get(id);
    if (!entry) return;
    if (!hasFullAccess && !isExerciseFree(entry.question.difficulty)) {
      setLockedExercise(entry.question);
      return;
    }
    window.location.hash = `#/exercises/${encodeURIComponent(id)}`;
  };

  const currentTourId: TourId =
    route.view === "curriculum"
      ? "curriculum"
      : route.view === "lesson"
        ? "lesson"
        : route.view === "exercises"
          ? "exercises"
          : route.view === "exercise"
            ? "exercise"
            : "intro";

  return (
    <TourProvider userId={user.id} currentTourId={currentTourId}>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="fixed top-2 left-2 z-20 -translate-y-20 bg-obsidian px-4 py-3 text-on-obsidian focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header
        route={route}
        xp={totalXp}
        email={user.email}
        avatarUrl={avatarUrl}
        onAvatarChange={handleAvatarChange}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onSignOut={() => {
          void onSignOut().catch(() => {
            setNotice("Could not sign out. Try again.");
          });
        }}
      />
      {route.view === "lesson" && activeLesson && activeUnlocked ? (
        <LessonView
          entry={activeLesson}
          completed={completed}
          bookmarked={bookmarked}
          depth={depth}
          language={language}
          unlockAll={hasFullAccess}
          onDepthChange={handleDepthChange}
          onLanguageChange={handleLanguageChange}
          onToggleComplete={toggleComplete}
          onToggleBookmark={toggleBookmark}
          onOpenLesson={openLesson}
          onBackToCurriculum={backToCurriculum}
        />
      ) : route.view === "curriculum" ? (
        <Training
          completed={completed}
          bookmarked={bookmarked}
          exerciseXp={exerciseXp}
          unlockAll={hasFullAccess}
          stage={stage}
          setStage={handleSetStage}
          onLockedStage={setLockedStageIndex}
          expandedTopics={expandedTopics}
          toggleTopic={toggleTopic}
          openLesson={openLesson}
          onToggleBookmark={toggleBookmark}
          resume={resume}
          notice={notice}
        />
      ) : route.view === "exercise" && activeExercise && activeExerciseAllowed ? (
        <ExerciseCompiler
          topic={activeExercise.topic}
          question={activeExercise.question}
          solved={solvedExercises.has(activeExercise.question.id)}
          darkMode={darkMode}
          unlockAll={hasFullAccess}
          onMarkSolved={markExerciseSolved}
          onBack={() => {
            window.location.hash = exercisesRoute;
          }}
          onOpenExercise={openExercise}
        />
      ) : route.view === "exercises" ? (
        <CodingExercises
          solvedIds={solvedExercises}
          exerciseXp={exerciseXp}
          unlockAll={hasFullAccess}
          onSolve={openExercise}
        />
      ) : route.view === "pricing" ? (
        <PricingPage
          onBack={() => {
            window.location.hash = curriculumRoute;
          }}
        />
      ) : (
        <Landing completed={completed.size} />
      )}
      {lockedStageIndex !== null && (
        <LockedStageDialog
          stageIndex={lockedStageIndex}
          completed={completed}
          onClose={closeLockedStageDialog}
        />
      )}
      {lockedExercise && (
        <LockedExerciseDialog
          question={lockedExercise}
          onClose={() => setLockedExercise(null)}
          onExploreFree={() => {
            setLockedExercise(null);
            window.location.hash = exercisesRoute;
          }}
        />
      )}
      {hasFullAccess && <AdminLiveBar />}
      <footer className="border-t border-rule">
        <div
          className={`${shell} flex min-h-[76px] flex-wrap items-center justify-between gap-x-5 py-2`}
        >
          <p className="font-serif text-lg tracking-[-.04em]">React Dojo</p>
          <p className={`${micro} hidden text-muted sm:block`}>Learn · Practice · Repeat</p>
          <a
            href={inLearning ? homeRoute : curriculumRoute}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-vermilion hover:underline"
          >
            {inLearning ? "Back home" : "View curriculum"}
            <Glyph name="diagonal" size={15} />
          </a>
        </div>
      </footer>
    </TourProvider>
  );
}
