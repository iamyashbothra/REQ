import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ExerciseQuestion } from "../exercises/types";
import { getExerciseXp } from "../exercises/xp";

const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";

export default function LockedExerciseDialog({
  question,
  tierLabel,
  onClose,
  onExploreFree,
}: {
  question?: ExerciseQuestion | null;
  tierLabel?: string;
  onClose: () => void;
  onExploreFree: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const title = question ? question.title : `${tierLabel ?? "Medium & Hard"} exercises`;
  const xp = question ? getExerciseXp(question.difficulty) : null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="locked-ex-title"
        className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg animate-enter overflow-y-auto border border-rule bg-paper p-5 shadow-xl sm:p-9"
      >
        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-8 place-items-center text-muted hover:text-vermilion"
        >
          <svg
            aria-hidden="true"
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <p className={`${micro} inline-flex items-center gap-1.5 text-vermilion`}>
          <svg
            aria-hidden="true"
            width={13}
            height={13}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="5" y="11" width="14" height="10" rx="1.5" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Pro tier · Paid section
        </p>

        <h2
          id="locked-ex-title"
          className="mt-2 font-serif text-3xl tracking-[-.05em] text-ink sm:text-4xl"
        >
          Unlock {question ? question.difficulty : "Medium & Hard"} drills
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          <strong className="text-ink">Easy exercises are free</strong> for everyone.{" "}
          <strong className="text-ink">Medium (+{getExerciseXp("Medium")} XP)</strong> and{" "}
          <strong className="text-ink">Hard (+{getExerciseXp("Hard")} XP)</strong> production
          challenges — with full dry-run solutions and scoring — are part of React Dojo Pro.
        </p>

        <div className="mt-5 rounded-md border border-rule bg-sheet p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-bold text-ink">{title}</span>
            {xp && (
              <span className="shrink-0 rounded-sm border border-rule bg-surface-lo px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-vermilion">
                +{xp} XP
              </span>
            )}
          </div>
          <ul className="mt-3 space-y-1.5 border-t border-rule pt-3 text-xs text-muted">
            <li>• Full access to all 180 Medium &amp; Hard React 19 drills</li>
            <li>• Complete runnable dry-run solutions &amp; live execution traces</li>
            <li>• Higher XP rewards (+30 XP Medium / +50 XP Hard)</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            window.location.hash = "#/pricing";
          }}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
        >
          <span className="font-mono text-xs line-through opacity-75">₹499</span>
          <span>Reveal Pro Offer · ₹X9 →</span>
        </button>

        <button
          type="button"
          onClick={onExploreFree}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-sm border border-rule bg-sheet px-4 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
        >
          Practice free Easy exercises
        </button>
      </section>
    </div>,
    document.body,
  );
}
