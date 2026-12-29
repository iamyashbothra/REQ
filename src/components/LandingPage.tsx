import { useEffect, useRef, useState } from "react";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import FujiPrint from "./FujiPrint";
import DojoLogo from "./DojoLogo";
import { StoryScrollPath } from "./story/StorySketches";
import { ChapterDepthLayers, ChapterTransformation } from "./story/StoryChapters";
import {
  ChapterAscent,
  ChapterCraft,
  ChapterEpilogue,
  ChapterLiveLab,
} from "./story/StoryInteractive";

const micro = "font-mono text-[11px] font-medium tracking-[.16em] uppercase";
const PING_MS = 30_000;

const CHAPTERS = [
  { id: "story-prologue", kanji: "序", label: "Prologue" },
  { id: "story-trap", kanji: "幻", label: "Illusion" },
  { id: "story-depth", kanji: "深", label: "Depth" },
  { id: "story-practice", kanji: "技", label: "Practice" },
  { id: "story-ascent", kanji: "道", label: "Ascent" },
  { id: "story-craft", kanji: "心", label: "Craft" },
  { id: "story-gate", kanji: "門", label: "The Gate" },
] as const;

/**
 * Keeps sending silent presence heartbeats so the admin-only live visitor badge
 * reflects active readers without displaying any count publicly on the landing page.
 */
function usePresencePing(): void {
  useEffect(() => {
    async function ping() {
      try {
        await fetch("/api/presence/ping", { method: "POST", credentials: "include" });
      } catch {
        /* silent */
      }
    }
    void ping();
    const interval = window.setInterval(() => {
      void ping();
    }, PING_MS);
    return () => clearInterval(interval);
  }, []);
}

export default function LandingPage({ onEnter }: { onEnter: () => void }) {
  const prefersReducedMotion = useReducedMotion();
  const storyRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<string>("story-prologue");
  const [pointerTilt, setPointerTilt] = useState({ x: 0, y: 0 });
  const [entering, setEntering] = useState(false);

  usePresencePing();

  // Master scroll progress across the entire continuous documentary
  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start start", "end end"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  // Subtle parallax depth for the Prologue hero composition
  const heroArtY = useTransform(scrollYProgress, [0, 0.2], [0, prefersReducedMotion ? 0 : 68]);
  const heroTextY = useTransform(scrollYProgress, [0, 0.2], [0, prefersReducedMotion ? 0 : -34]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.19], [1, prefersReducedMotion ? 1 : 0.22]);

  // Track which chapter is currently on screen for the minimal chapter rail
  useEffect(() => {
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { threshold: [0.2, 0.45, 0.7] },
    );
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setPointerTilt({ x: nx, y: ny });
  }

  function handleEnter() {
    if (prefersReducedMotion) {
      onEnter();
      return;
    }
    setEntering(true);
    window.setTimeout(() => onEnter(), 340);
  }

  function jumpTo(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={storyRef}
        className={`relative overflow-x-clip bg-paper text-ink transition-opacity duration-300 ${
          entering ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Hairline scroll-progress ink rule pinned at the very top edge */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
          className="fixed top-0 right-0 left-0 z-50 h-[2px] bg-vermilion-solid"
        />

        {/* Minimal floating top wordmark + quiet skip/enter control */}
        <header className="fixed top-0 right-0 left-0 z-40 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-9 lg:px-14">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => jumpTo("story-prologue")}
              className="flex min-h-10 items-center gap-2 rounded-full border border-rule/70 bg-paper/80 px-3 py-1.5 font-serif text-base font-semibold tracking-[-.04em] text-ink backdrop-blur-md transition-colors hover:border-vermilion"
            >
              <DojoLogo size="xs" />
              <span>React Dojo</span>
            </button>

            <button
              type="button"
              onClick={handleEnter}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-rule/80 bg-sheet/85 px-4 font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-ink shadow-sm backdrop-blur-md transition-colors hover:border-vermilion hover:text-vermilion"
            >
              Sign in →
            </button>
          </div>
        </header>

        {/* Quiet desktop vertical chapter navigation rail */}
        <nav
          aria-label="Story chapters"
          className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
        >
          {CHAPTERS.map((chapter) => {
            const active = activeChapter === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => jumpTo(chapter.id)}
                className="group flex items-center gap-2.5"
              >
                <span
                  className={`font-mono text-[9px] tracking-[.14em] uppercase transition-all ${
                    active
                      ? "translate-x-0 text-vermilion opacity-100"
                      : "translate-x-1 text-muted opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                  }`}
                >
                  {chapter.label}
                </span>
                <span
                  aria-label={`${chapter.label} chapter`}
                  className={`grid size-6 place-items-center rounded-full border font-jp text-[10px] transition-all ${
                    active
                      ? "scale-110 border-vermilion bg-vermilion-solid text-on-accent shadow-sm"
                      : "border-rule bg-paper/80 text-muted group-hover:border-vermilion group-hover:text-vermilion"
                  }`}
                >
                  {chapter.kanji}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Continuous scroll-drawn organic pencil stroke spanning the entire documentary */}
        <StoryScrollPath progress={scrollYProgress} />

        <main id="main" tabIndex={-1} className="relative z-10">
          {/* ── PROLOGUE ─────────────────────────────────────────────────── */}
          <section
            id="story-prologue"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setPointerTilt({ x: 0, y: 0 })}
            className="dojo-home-hero relative mx-auto grid min-h-[100dvh] w-full max-w-[1320px] items-center gap-8 pr-4 pl-8 pt-20 pb-14 sm:px-9 sm:pt-24 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12 lg:px-14 landscape:grid-cols-[0.9fr_1.1fr]"
          >
            <motion.div
              style={{ y: heroTextY, opacity: heroOpacity }}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
              className="relative z-10"
            >
              <p className={`${micro} mb-5 flex items-center gap-3 text-vermilion`}>
                <span className="h-px w-8 bg-vermilion" /> Prologue · 序 An Interactive Essay
              </p>

              <h1 className="dojo-hero-title font-serif text-[clamp(2.85rem,9.2vw,7.4rem)] leading-[0.86] font-medium tracking-[-.075em] text-ink">
                Stop watching.
                <br />
                <em className="font-medium text-vermilion">Start seeing.</em>
              </h1>

              <p className="mt-6 max-w-md text-[15px] leading-7 text-muted sm:mt-8 sm:text-base sm:leading-8">
                This isn&apos;t another tutorial site. It is a quiet dojo designed to turn passive
                React watchers into engineers who understand what happens beneath the screen.
              </p>

              <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
                <button
                  type="button"
                  onClick={() => jumpTo("story-trap")}
                  className="group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-vermilion-solid px-6 text-sm font-bold text-on-accent shadow-md transition-all hover:-translate-y-0.5 hover:bg-deep-red sm:w-auto"
                >
                  Scroll the story
                  <svg
                    aria-hidden="true"
                    width={15}
                    height={15}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform group-hover:translate-y-0.5"
                  >
                    <path d="M12 5v14m-6-6 6 6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleEnter}
                  className="font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-muted transition-colors hover:text-vermilion"
                >
                  Skip to dojo →
                </button>
              </div>
            </motion.div>

            {/* Pointer-reactive Mount Fuji woodblock plate */}
            <motion.figure
              style={{
                y: heroArtY,
                transform: prefersReducedMotion
                  ? undefined
                  : `perspective(1100px) rotateY(${pointerTilt.x * 4}deg) rotateX(${-pointerTilt.y * 3}deg)`,
                transition: "transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)",
              }}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, rotate: 1 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.95, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
              className="dojo-art-plate relative z-10 mt-2 min-w-0 border border-rule bg-frame p-2.5 sm:mt-0 sm:p-3.5"
            >
              <div className="dojo-art-window relative aspect-[1.2] overflow-hidden border border-frame-border">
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
                className={`${micro} flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 pt-2.5 text-[10px] text-frame-caption`}
              >
                <span>Plate 01 · The Ascent</span>
                <span>Follow the ink stroke downward</span>
              </figcaption>
            </motion.figure>

            {/* Subtle scroll cue */}
            <button
              type="button"
              onClick={() => jumpTo("story-trap")}
              aria-label="Scroll to Chapter I"
              className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-muted/75 transition-colors hover:text-vermilion lg:flex"
            >
              <span className="font-mono text-[9px] tracking-[.2em] uppercase">Scroll to draw</span>
              <span className="h-7 w-px bg-current" />
            </button>
          </section>

          {/* ── CHAPTER I: The Illusion vs. The Engineer's Mind ──────────── */}
          <ChapterTransformation />

          {/* ── CHAPTER II: One Concept, Three Depths ────────────────────── */}
          <ChapterDepthLayers />

          {/* ── CHAPTER III: Interactive Batching Bug Live Lab ───────────── */}
          <ChapterLiveLab />

          {/* ── CHAPTER IV: Six-Belt Ascending Ridge ─────────────────────── */}
          <ChapterAscent />

          {/* ── CHAPTER V: Surface Answer vs. Quiet Craft ────────────────── */}
          <ChapterCraft />

          {/* ── EPILOGUE: The Enso Gate into Auth ────────────────────────── */}
          <ChapterEpilogue progress={scrollYProgress} onEnter={handleEnter} />
        </main>
      </div>
    </MotionConfig>
  );
}
