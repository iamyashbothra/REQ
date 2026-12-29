import { useEffect } from "react";
import type { RefObject } from "react";

/**
 * Scroll-linked reading spotlight hook for Lessons and Exercise views (NOT Curriculum).
 * Smoothly dims blocks above and below the active reading band while keeping the
 * blocks currently passing through the viewport center crisp and brightly lit.
 *
 * Targets direct reading sections/cards/steps inside `containerRef` and supports
 * either window scrolling or scrollable panel containers (`scrollContainerRef`).
 */
export function useScrollFocus(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = [],
  scrollContainerRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const scroller = scrollContainerRef?.current ?? null;
    const selector =
      "section, article, .reading-prose-card, .reading-disclosure, [data-focus-block]";

    let rafId = 0;

    function getItems(): HTMLElement[] {
      if (!root) return [];
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector));
      // Avoid double-dimming deeply nested cards inside a parent card: keep leaf-like meaningful blocks
      return nodes.filter((el) => {
        if (el.closest(".no-scroll-focus")) return false;
        const r = el.getBoundingClientRect();
        return r.height >= 28;
      });
    }

    function updateFocus() {
      const items = getItems();
      if (items.length === 0) return;

      const bounds = scroller
        ? scroller.getBoundingClientRect()
        : { top: 0, bottom: window.innerHeight, height: window.innerHeight };

      const centerY = bounds.top + bounds.height * 0.48;
      const litHalfBand = Math.max(150, bounds.height * 0.34);
      const nearHalfBand = Math.max(280, bounds.height * 0.56);

      for (const el of items) {
        if (!el.classList.contains("scroll-focus-item")) {
          el.classList.add("scroll-focus-item");
        }

        const r = el.getBoundingClientRect();
        const blockCenter = r.top + Math.min(r.height, bounds.height * 0.8) / 2;
        const intersectsCenter = r.top <= centerY + litHalfBand * 0.65 && r.bottom >= centerY - litHalfBand * 0.65;
        const dist = Math.abs(blockCenter - centerY);

        let state: "lit" | "near" | "dim-above" | "dim-below";
        if (intersectsCenter || dist <= litHalfBand || r.height > bounds.height * 0.72) {
          state = "lit";
        } else if (dist <= nearHalfBand) {
          state = "near";
        } else {
          state = blockCenter < centerY ? "dim-above" : "dim-below";
        }

        if (el.dataset.focusState !== state) {
          el.dataset.focusState = state;
        }
      }
    }

    function schedule() {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateFocus);
    }

    // Initial pass + delayed pass for async/animated renders
    schedule();
    const timer = window.setTimeout(updateFocus, 180);

    const scrollTarget: EventTarget = scroller ?? window;
    scrollTarget.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    // Re-evaluate when inner content toggles (tabs, disclosures, ash reveal)
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      scrollTarget.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
