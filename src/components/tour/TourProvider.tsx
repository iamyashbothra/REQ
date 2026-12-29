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

  const startTour = useCallback(
    (tourId: TourId, startAt = 0, single = false) => {
      setActiveTourId(tourId);
      setStepIndex(Math.max(0, startAt));
      setSingleFeature(single);
    },
    [],
  );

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

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Node && !wrapRef.current?.contains(e.target)) {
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

  const pageTour = currentTourId ? TOURS[currentTourId] : TOURS.intro;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        data-tour="tour-help-trigger"
        aria-label="Open interactive guide menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`grid size-9 place-items-center rounded-full border font-mono text-sm font-bold transition-colors sm:size-10 ${
          open
            ? "border-vermilion bg-vermilion-solid text-on-accent"
            : "border-rule bg-sheet text-muted hover:border-vermilion hover:text-vermilion"
        }`}
      >
        ?
      </button>

      {open && (
        <>
          {/* Mobile backdrop for clean bottom-drawer feel */}
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-scrim backdrop-blur-[1px] sm:hidden"
          />
          <div
            role="menu"
            aria-label="Contextual guidance menu"
            className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-50 mx-auto max-h-[75dvh] max-w-md overflow-y-auto rounded-2xl border border-rule bg-sheet p-4 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.6)] sm:absolute sm:top-full sm:right-0 sm:bottom-auto sm:left-auto sm:mx-0 sm:mt-2 sm:max-h-[calc(100dvh-5.5rem)] sm:w-80 sm:rounded-xl sm:p-3"
          >
            <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-rule sm:hidden" />
            <div className="border-b border-rule/70 px-2 pb-2.5">
              <p className="font-mono text-[10px] font-semibold tracking-[.14em] uppercase text-vermilion">
                Dojo Guide · 導
              </p>
              <p className="mt-0.5 text-xs text-muted">{pageTour.subtitle}</p>
            </div>

            {/* Primary action: Launch/replay current page tour */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                startTour(pageTour.id, 0, false);
              }}
              className="mt-2.5 flex min-h-11 w-full items-center justify-between rounded-lg bg-vermilion-solid px-3.5 py-2.5 text-left text-xs font-bold text-on-accent transition-colors hover:bg-deep-red"
            >
              <span>
                {isTourCompleted(pageTour.id) ? "Replay" : "Start"} {pageTour.title}
              </span>
              <span aria-hidden="true">→</span>
            </button>

            {/* Individual feature spotlights for the current page */}
            <div className="mt-3">
              <p className="px-2 font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-muted">
                Spotlight a single feature
              </p>
              <ul className="mt-1 space-y-0.5">
                {pageTour.steps.map((s, idx) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        startTour(pageTour.id, idx, true);
                      }}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-hover hover:text-vermilion"
                    >
                      <span
                        lang="ja"
                        className="grid size-6 shrink-0 place-items-center rounded-sm border border-rule bg-surface-lo font-jp text-[11px] text-vermilion"
                      >
                        {s.kanji}
                      </span>
                      <span className="truncate font-medium">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* All Dojo tours overview */}
            <div className="mt-3 border-t border-rule/70 pt-2.5">
              <p className="px-2 font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-muted">
                All walkthroughs
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
                {TOUR_ORDER.map((id) => {
                  const t = TOURS[id];
                  const done = isTourCompleted(id);
                  const canRun = id === "intro" || id === currentTourId;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!canRun}
                      title={
                        canRun
                          ? `Start ${t.title}`
                          : `Visit ${t.title.replace(" Tour", "")} to run`
                      }
                      onClick={() => {
                        setOpen(false);
                        startTour(id, 0, false);
                      }}
                      className={`min-h-8 rounded-sm border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                        done
                          ? "border-positive-soft/40 bg-positive-soft/12 text-positive"
                          : canRun
                            ? "border-rule bg-paper text-ink hover:border-vermilion hover:text-vermilion"
                            : "cursor-not-allowed border-rule/60 bg-surface-lo/50 text-muted/60"
                      }`}
                    >
                      {done ? "✓ " : ""}
                      {id === "intro" ? "Intro" : t.title.replace(" Tour", "")}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  resetAllTours();
                  setOpen(false);
                  startTour("intro", 0, false);
                }}
                className="mt-2.5 min-h-9 w-full rounded-md px-2 py-1.5 text-left text-[11px] font-medium text-muted transition-colors hover:bg-surface-hover hover:text-vermilion"
              >
                ↺ Reset all tour progress &amp; replay intro
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
