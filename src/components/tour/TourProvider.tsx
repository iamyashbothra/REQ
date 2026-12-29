import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { loadTourProgress, saveTourProgress } from "./storage";
import { TOURS, TOUR_ORDER } from "./tours";
import TourOverlay from "./TourOverlay";
import type { TourId, TourProgress } from "./types";

interface TourContextValue {
  activeTourId: TourId | null;
  progress: TourProgress;
  startTour: (tourId: TourId, stepIndex?: number, singleFeature?: boolean) => void;
  closeTour: (completed?: boolean) => void;
  resetAllTours: () => void;
  isTourCompleted: (tourId: TourId) => boolean;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error("useTour must be used inside TourProvider");
  }
  return ctx;
}

export function TourProvider({
  userId,
  currentTourId,
  children,
}: {
  userId: string;
  currentTourId: TourId | null;
  children: ReactNode;
}) {
  const [progress, setProgress] = useState<TourProgress>(() => loadTourProgress(userId));
  const [activeTourId, setActiveTourId] = useState<TourId | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [singleFeature, setSingleFeature] = useState(false);

  const persist = useCallback(
    (next: TourProgress) => {
      setProgress(next);
      saveTourProgress(userId, next);
    },
    [userId],
  );

  // First-time onboarding: automatically launch the short 4-step Intro tour once per user
  useEffect(() => {
    if (progress.completed.intro || progress.dismissed.intro) return;
    if (activeTourId) return;
    const timer = window.setTimeout(() => {
      setActiveTourId("intro");
      setStepIndex(0);
      setSingleFeature(false);
    }, 650);
    return () => window.clearTimeout(timer);
    // Intentionally only trigger on initial user load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Close tour automatically if user switches to a completely different view
  const prevViewRef = useRef(currentTourId);
  useEffect(() => {
    if (prevViewRef.current !== currentTourId && activeTourId && activeTourId !== "intro") {
      setActiveTourId(null);
    }
    prevViewRef.current = currentTourId;
  }, [currentTourId, activeTourId]);

  const startTour = useCallback((tourId: TourId, startAt = 0, single = false) => {
    setActiveTourId(tourId);
    setStepIndex(Math.max(0, startAt));
    setSingleFeature(single);
  }, []);

  const closeTour = useCallback(
    (completed = false) => {
      if (!activeTourId) return;
      if (!singleFeature) {
        const next: TourProgress = {
          completed: completed
            ? { ...progress.completed, [activeTourId]: true }
            : progress.completed,
          dismissed: { ...progress.dismissed, [activeTourId]: true },
        };
        persist(next);
      }
      setActiveTourId(null);
      setSingleFeature(false);
    },
    [activeTourId, singleFeature, progress, persist],
  );

  const resetAllTours = useCallback(() => {
    const fresh: TourProgress = { completed: {}, dismissed: {} };
    persist(fresh);
  }, [persist]);

  const isTourCompleted = useCallback(
    (tourId: TourId) => Boolean(progress.completed[tourId]),
    [progress.completed],
  );

  const value = useMemo<TourContextValue>(
    () => ({
      activeTourId,
      progress,
      startTour,
      closeTour,
      resetAllTours,
      isTourCompleted,
    }),
    [activeTourId, progress, startTour, closeTour, resetAllTours, isTourCompleted],
  );

  const activeTour = activeTourId ? TOURS[activeTourId] : null;

  return (
    <TourContext.Provider value={value}>
      {children}
      {activeTour && (
        <TourOverlay
          tour={activeTour}
          stepIndex={stepIndex}
          singleFeatureMode={singleFeature}
          onNext={() => setStepIndex((i) => Math.min(activeTour.steps.length - 1, i + 1))}
          onPrev={() => setStepIndex((i) => Math.max(0, i - 1))}
          onClose={closeTour}
        />
      )}
    </TourContext.Provider>
  );
}

/**
 * Persistent contextual Help / Tour menu button mounted in the Dojo header.
 * Understands the active page, lets users replay that page's tour, explore any
 * single feature highlight, revisit the full Dojo intro, or reset tour progress.
 */
export function TourHelpButton({ currentTourId }: { currentTourId: TourId | null }) {
  const { startTour, isTourCompleted, resetAllTours } = useTour();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobileQuery = "(max-width: 639px), (max-height: 519px)";
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(mobileQuery).matches);

  useEffect(() => {
    const media = window.matchMedia(mobileQuery);
    const update = () => setIsMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (
        e.target instanceof Node &&
        !wrapRef.current?.contains(e.target) &&
        !panelRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLButtonElement>("[data-guide-close]")?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const buttons = Array.from(
        panelRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [],
      );
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", trapFocus);
      triggerRef.current?.focus();
    };
  }, [open, isMobile]);

  const pageTour = currentTourId ? TOURS[currentTourId] : TOURS.intro;

  const launchTour = (id: TourId, index = 0, single = false) => {
    setOpen(false);
    startTour(id, index, single);
  };

  const primaryAction = (
    <button
      type="button"
      onClick={() => launchTour(pageTour.id)}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-vermilion-solid px-4 py-2.5 text-left text-sm font-bold text-on-accent transition-colors hover:bg-deep-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion"
    >
      <span>
        {isTourCompleted(pageTour.id) ? "Replay" : "Start"} {pageTour.title}
      </span>
      <span aria-hidden="true" className="shrink-0">
        →
      </span>
    </button>
  );

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={isMobile || undefined}
      aria-labelledby="dojo-guide-heading"
      className={
        isMobile
          ? "fixed inset-x-0 bottom-0 z-[101] mx-auto flex max-w-xl flex-col overflow-hidden rounded-t-2xl border-t border-rule bg-sheet shadow-[0_-16px_48px_rgba(0,0,0,0.25)]"
          : "absolute top-full right-0 z-50 mt-2 flex max-h-[calc(100dvh-5.5rem)] w-80 flex-col overflow-hidden rounded-xl border border-rule bg-sheet shadow-[0_24px_64px_-16px_rgba(0,0,0,0.6)]"
      }
      style={
        isMobile
          ? { maxHeight: "min(88dvh, calc(100dvh - env(safe-area-inset-top) - 0.5rem))" }
          : undefined
      }
    >
      <div
        className={
          isMobile
            ? "shrink-0 border-b border-rule/70 px-5 pt-3 pb-4"
            : "shrink-0 border-b border-rule/70 p-3"
        }
      >
        {isMobile && (
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-rule" />
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="dojo-guide-heading"
              className="font-mono text-xs font-semibold tracking-[.14em] text-vermilion uppercase"
            >
              Dojo Guide · 導
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted">{pageTour.subtitle}</p>
          </div>
          {isMobile && (
            <button
              data-guide-close
              type="button"
              aria-label="Close Dojo Guide"
              onClick={() => setOpen(false)}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-rule text-muted hover:text-vermilion focus-visible:outline-2 focus-visible:outline-vermilion"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
        {!isMobile && <div className="mt-3">{primaryAction}</div>}
      </div>

      <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-3">
        <section aria-label="Feature guides">
          <h3 className="px-1 font-mono text-[11px] font-semibold tracking-[.1em] text-muted uppercase">
            Spotlight a single feature
          </h3>
          <ul className="mt-2 space-y-1">
            {pageTour.steps.map((step, index) => (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => launchTour(pageTour.id, index, true)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-ink transition-colors hover:bg-surface-hover hover:text-vermilion focus-visible:outline-2 focus-visible:outline-vermilion"
                >
                  <span
                    lang="ja"
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-sm border border-rule bg-surface-lo font-jp text-sm text-vermilion"
                  >
                    {step.kanji}
                  </span>
                  <span className="min-w-0 font-medium">{step.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-4 border-t border-rule/70 pt-3" aria-label="All walkthroughs">
          <h3 className="px-1 font-mono text-[11px] font-semibold tracking-[.1em] text-muted uppercase">
            All walkthroughs
          </h3>
          {isMobile && (
            <p className="mt-1 px-1 text-xs leading-5 text-muted">
              Open the corresponding page to start its walkthrough.
            </p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">
            {TOUR_ORDER.map((id) => {
              const tour = TOURS[id];
              const done = isTourCompleted(id);
              const canRun = id === "intro" || id === currentTourId;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!canRun}
                  title={
                    canRun
                      ? `Start ${tour.title}`
                      : `Visit ${tour.title.replace(" Tour", "")} to run`
                  }
                  onClick={() => launchTour(id)}
                  className={`min-h-11 rounded-md border px-3 py-2 text-left font-mono text-xs sm:min-h-8 sm:px-2.5 sm:text-[10px] ${
                    !canRun
                      ? "cursor-not-allowed border-rule/60 bg-surface-lo/50 text-muted/70"
                      : done
                        ? "border-positive-soft/40 bg-positive-soft/12 text-positive"
                        : "border-rule bg-paper text-ink hover:border-vermilion hover:text-vermilion"
                  }`}
                >
                  {done ? "✓ " : ""}
                  {id === "intro" ? "Intro" : tour.title.replace(" Tour", "")}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              resetAllTours();
              launchTour("intro");
            }}
            className="mt-2 min-h-11 w-full rounded-md px-2 py-2 text-left text-xs font-medium text-muted hover:bg-surface-hover hover:text-vermilion"
          >
            ↺ Reset all tour progress &amp; replay intro
          </button>
        </section>
      </div>
      {isMobile && (
        <div className="shrink-0 border-t border-rule/70 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {primaryAction}
        </div>
      )}
    </div>
  );

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-tour="tour-help-trigger"
        aria-label="Open interactive guide menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`grid size-9 place-items-center rounded-full border font-mono text-sm font-bold transition-colors sm:size-10 ${
          open
            ? "border-vermilion bg-vermilion-solid text-on-accent"
            : "border-rule bg-sheet text-muted hover:border-vermilion hover:text-vermilion"
        }`}
      >
        ?
      </button>
      {open &&
        (isMobile
          ? createPortal(
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 z-[100] bg-scrim"
                />
                {panel}
              </>,
              document.body,
            )
          : panel)}
    </div>
  );
}
