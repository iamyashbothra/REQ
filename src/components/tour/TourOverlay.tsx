import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { TourDefinition, TourStep } from "./types";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 6;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getVisibleRect(selector?: string): Rect | null {
  if (!selector) return null;
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

/**
 * Mobile-first Japanese-inspired spotlight overlay.
 * - On mobile/compact landscape: renders a clean swipeable bottom/top sheet
 *   and scrolls target elements cleanly AWAY from the sheet so they never overlap.
 * - On desktop/tablet: positions a crisp contextual popover with a pointer nib.
 */
export default function TourOverlay({
  tour,
  stepIndex,
  singleFeatureMode,
  onNext,
  onPrev,
  onClose,
}: {
  tour: TourDefinition;
  stepIndex: number;
  singleFeatureMode: boolean;
  onNext: () => void;
  onPrev: () => void;
  onClose: (completed: boolean) => void;
}) {
  const step: TourStep | undefined = tour.steps[stepIndex];
  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const isMobile = vp.w < 640 || vp.h < 520;
  const isLast = singleFeatureMode || stepIndex === tour.steps.length - 1;

  const updateRect = useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    setRect(getVisibleRect(step?.target));
  }, [step?.target]);

  // Gently scroll target element into the safe visible zone away from mobile sheet
  useEffect(() => {
    if (!step?.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.target);
    if (el instanceof HTMLElement) {
      const r = el.getBoundingClientRect();
      const topSafe = isMobile
        ? Math.max(12, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0) + 8
        : 84;
      const bottomSafe = isMobile ? window.innerHeight * 0.54 : 96;
      const needsScroll = r.top < topSafe || r.bottom > window.innerHeight - bottomSafe;
      if (needsScroll) {
        const computed = window.getComputedStyle(el);
        const isStickyHeader =
          Boolean(el.closest("header")) ||
          computed.position === "fixed" ||
          computed.position === "sticky";
        if (!isStickyHeader) {
          const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth";
          if (isMobile) {
            window.scrollBy({ top: r.top - topSafe, behavior });
          } else {
            el.scrollIntoView({ behavior, block: "center", inline: "nearest" });
          }
        }
      }
    }
    updateRect();
    const t1 = window.setTimeout(updateRect, 200);
    const t2 = window.setTimeout(updateRect, 450);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [step?.target, stepIndex, isMobile, updateRect]);

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose(false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (isLast) onClose(true);
        else onNext();
      } else if (e.key === "ArrowLeft" && !singleFeatureMode && stepIndex > 0) {
        e.preventDefault();
        onPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isLast, onClose, onNext, onPrev, singleFeatureMode, stepIndex]);

  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    const touch = e.changedTouches[0];
    if (singleFeatureMode || !start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) <= Math.abs(dy)) return;
    if (dx < 0) {
      if (isLast) onClose(true);
      else onNext();
    } else if (stepIndex > 0) {
      onPrev();
    }
  }

  if (!step || typeof document === "undefined") return null;

  // Clamp spotlight hole strictly inside the viewport
  const hole = rect
    ? {
        x: Math.max(3, rect.left - PAD),
        y: Math.max(3, rect.top - PAD),
        w: Math.max(0, Math.min(vp.w - 6, rect.width + PAD * 2)),
        h: Math.max(0, Math.min(vp.h - 6, rect.height + PAD * 2)),
      }
    : null;

  // Decide card position
  let cardStyle: React.CSSProperties;
  let pointerSide: "top" | "bottom" | "left" | "right" | null = null;
  let dockTop = false;

  if (isMobile) {
    // Place sheet opposite the spotlighted element so it NEVER hides the highlighted target
    const targetCenterY = hole ? hole.y + hole.h / 2 : vp.h * 0.25;
    dockTop = Boolean(hole) && targetCenterY > vp.h * 0.56;
    cardStyle = {
      position: "fixed",
      left: "0.5rem",
      right: "0.5rem",
      marginInline: "auto",
      maxWidth: "min(28rem, calc(100vw - 1rem))",
      maxHeight: "min(52dvh, calc(100dvh - 2rem))",
      ...(dockTop
        ? { top: "max(0.5rem, env(safe-area-inset-top))" }
        : { bottom: "max(0.5rem, env(safe-area-inset-bottom))" }),
    };
  } else if (!hole) {
    cardStyle = {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: Math.min(360, vp.w - 24),
    };
  } else {
    const cardWidth = Math.min(360, vp.w - 24);
    const gap = 16;
    const estH = 230;
    const spaceBelow = vp.h - (hole.y + hole.h);
    const spaceAbove = hole.y;
    const spaceRight = vp.w - (hole.x + hole.w);
    const spaceLeft = hole.x;

    let place = step.placement ?? "bottom";
    if (place === "bottom" && spaceBelow < estH + gap && spaceAbove > spaceBelow) place = "top";
    if (place === "top" && spaceAbove < estH + gap && spaceBelow > spaceAbove) place = "bottom";
    if (place === "left" && spaceLeft < cardWidth + gap)
      place = spaceBelow >= estH ? "bottom" : "top";
    if (place === "right" && spaceRight < cardWidth + gap)
      place = spaceBelow >= estH ? "bottom" : "top";

    if (place === "left") {
      pointerSide = "right";
      cardStyle = {
        position: "fixed",
        width: cardWidth,
        left: clamp(hole.x - cardWidth - gap, 12, vp.w - cardWidth - 12),
        top: clamp(hole.y + hole.h / 2 - estH / 2, 16, vp.h - estH - 16),
      };
    } else if (place === "right") {
      pointerSide = "left";
      cardStyle = {
        position: "fixed",
        width: cardWidth,
        left: clamp(hole.x + hole.w + gap, 12, vp.w - cardWidth - 12),
        top: clamp(hole.y + hole.h / 2 - estH / 2, 16, vp.h - estH - 16),
      };
    } else if (place === "top") {
      pointerSide = "bottom";
      cardStyle = {
        position: "fixed",
        width: cardWidth,
        left: clamp(hole.x + hole.w / 2 - cardWidth / 2, 12, vp.w - cardWidth - 12),
        bottom: clamp(vp.h - hole.y + gap, 16, vp.h - 200),
      };
    } else {
      pointerSide = "top";
      cardStyle = {
        position: "fixed",
        width: cardWidth,
        left: clamp(hole.x + hole.w / 2 - cardWidth / 2, 12, vp.w - cardWidth - 12),
        top: clamp(hole.y + hole.h + gap, 16, vp.h - estH - 16),
      };
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`${tour.title}: ${step.title}`}
      className="fixed inset-0 z-[100] pointer-events-none"
    >
      {/* Dim backdrop with SVG cutout */}
      <svg
        aria-hidden="true"
        className="fixed inset-0 h-full w-full pointer-events-none"
        style={{ width: vp.w, height: vp.h }}
      >
        <defs>
          <mask id="dojo-tour-mask">
            <rect x="0" y="0" width={vp.w} height={vp.h} fill="white" />
            {hole && (
              <rect x={hole.x} y={hole.y} width={hole.w} height={hole.h} rx="10" fill="black" />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={vp.w}
          height={vp.h}
          fill="rgba(16, 15, 13, 0.64)"
          mask="url(#dojo-tour-mask)"
        />
      </svg>

      {/* Backdrop click closes tour while keeping cutout interactive */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-auto"
        style={{
          clipPath:
            hole && step.allowInteract
              ? `polygon(0% 0%, 0% 100%, ${hole.x}px 100%, ${hole.x}px ${hole.y}px, ${hole.x + hole.w}px ${hole.y}px, ${hole.x + hole.w}px ${hole.y + hole.h}px, ${hole.x}px ${hole.y + hole.h}px, ${hole.x}px 100%, 100% 100%, 100% 0%)`
              : undefined,
        }}
        onClick={() => onClose(false)}
      />

      {/* Vermilion spotlight ring */}
      {hole && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
          className="fixed rounded-[10px] border-2 border-vermilion pointer-events-none"
          style={{
            left: hole.x,
            top: hole.y,
            width: hole.w,
            height: hole.h,
            boxShadow:
              "0 0 0 3px color-mix(in srgb, var(--color-vermilion) 24%, transparent), 0 0 24px color-mix(in srgb, var(--color-vermilion) 32%, transparent)",
          }}
        >
          <span className="absolute -top-1.5 -right-1.5 flex size-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-vermilion opacity-75" />
            <span className="relative inline-flex size-3 rounded-full bg-vermilion-solid" />
          </span>
        </motion.div>
      )}

      {/* Guidance card / mobile swipeable sheet */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          initial={{ opacity: 0, y: isMobile ? (dockTop ? -18 : 18) : 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: isMobile ? (dockTop ? -14 : 14) : -8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          style={cardStyle}
          className={`pointer-events-auto z-[101] border border-vermilion/45 bg-sheet shadow-[0_24px_64px_-16px_rgba(0,0,0,0.6)] ${
            isMobile
              ? "flex flex-col overflow-hidden rounded-2xl"
              : "overflow-y-auto rounded-xl p-5"
          }`}
        >
          <div
            className={
              isMobile ? "min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-2" : undefined
            }
          >
            {/* Mobile sheet indicator pill */}
            {isMobile && (
              <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-rule" />
            )}

            {/* Desktop pointer nib */}
            {!isMobile && pointerSide && (
              <span
                aria-hidden="true"
                className={`absolute size-3 rotate-45 border-vermilion/45 bg-sheet ${
                  pointerSide === "top"
                    ? "-top-[7px] left-1/2 -translate-x-1/2 border-t border-l"
                    : pointerSide === "bottom"
                      ? "-bottom-[7px] left-1/2 -translate-x-1/2 border-r border-b"
                      : pointerSide === "left"
                        ? "-left-[7px] top-1/2 -translate-y-1/2 border-b border-l"
                        : "-right-[7px] top-1/2 -translate-y-1/2 border-t border-r"
                }`}
              />
            )}

            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  lang="ja"
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-sm bg-vermilion-solid font-jp text-sm font-semibold text-on-accent"
                >
                  {step.kanji}
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-vermilion md:truncate">
                    {singleFeatureMode
                      ? "Quick Guide"
                      : `${stepIndex + 1} / ${tour.steps.length} · ${tour.title}`}
                  </p>
                  <h3 className="font-serif text-base leading-tight tracking-[-.02em] text-ink sm:text-lg md:truncate">
                    {step.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close guide"
                onClick={() => onClose(false)}
                className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-vermilion sm:size-8"
              >
                <svg
                  aria-hidden="true"
                  width={15}
                  height={15}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="mt-2.5 text-[13px] leading-relaxed text-ink/90 sm:text-sm">{step.body}</p>

            {(step.tip || step.actionHint) && (
              <p className="mt-2 rounded-md border-l-2 border-vermilion bg-surface-mid px-2.5 py-1.5 text-xs leading-5 text-muted">
                <strong className="text-vermilion">{step.actionHint ? "Try it: " : "Tip: "}</strong>
                {step.actionHint ?? step.tip}
              </p>
            )}
          </div>

          <div
            className={
              isMobile
                ? "flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-rule/80 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
                : "mt-3.5 flex items-center justify-between gap-2 border-t border-rule/80 pt-3"
            }
          >
            {!singleFeatureMode ? (
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {tour.steps.map((s, i) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all ${
                      i === stepIndex
                        ? "w-5 bg-vermilion-solid"
                        : i < stepIndex
                          ? "w-1.5 bg-vermilion/55"
                          : "w-1.5 bg-surface-hi"
                    }`}
                  />
                ))}
                {isMobile && (
                  <span className="ml-1 font-mono text-[9px] uppercase tracking-[.08em] text-muted/75">
                    Swipe
                  </span>
                )}
              </div>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-[.1em] text-muted">
                Tap outside to close
              </span>
            )}

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {!singleFeatureMode && stepIndex > 0 && (
                <button
                  type="button"
                  onClick={onPrev}
                  className="inline-flex min-h-11 items-center rounded-md border border-rule bg-paper px-3 text-sm font-semibold text-ink transition-colors hover:border-vermilion hover:text-vermilion sm:min-h-9 sm:text-xs"
                >
                  Back
                </button>
              )}
              {!singleFeatureMode && !isLast && (
                <button
                  type="button"
                  onClick={() => onClose(false)}
                  className="min-h-11 px-2 text-sm font-medium text-muted hover:text-ink sm:min-h-9 sm:text-xs"
                >
                  Skip
                </button>
              )}
              <button
                type="button"
                onClick={() => (isLast ? onClose(true) : onNext())}
                className="inline-flex min-h-11 items-center gap-1 rounded-md bg-vermilion-solid px-4 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red sm:min-h-9 sm:text-xs"
              >
                {isLast ? "Got it" : "Next →"}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body,
  );
}
