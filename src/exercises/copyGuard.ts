import { useEffect, useState } from "react";
import type React from "react";

function isAllowedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('[data-allow-copy="true"]'));
}

/**
 * Blocks copy, cut, drag, context menu, select-all, save, print, and view-source shortcuts
 * everywhere on the active view EXCEPT elements inside `[data-allow-copy="true"]`
 * (such as the user's editable code textarea inside the compiler).
 */
export function useCopyGuard(active = true) {
  const [warning, setWarning] = useState("");

  useEffect(() => {
    if (!active) return;

    let timer: number | null = null;
    const flash = (msg: string) => {
      setWarning(msg);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setWarning(""), 2400);
    };

    const onCopyOrCut = (e: ClipboardEvent) => {
      if (isAllowedTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.clipboardData) e.clipboardData.setData("text/plain", "");
      flash("Copying exercise questions is disabled.");
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isAllowedTarget(e.target)) return;
      e.preventDefault();
      flash("Right-click copy is disabled on exercises.");
    };

    const onSelectStart = (e: Event) => {
      if (isAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const onDragStart = (e: DragEvent) => {
      if (isAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      // Always block print/save/view-source on protected exercise pages
      if (key === "p" || key === "s" || key === "u") {
        e.preventDefault();
        flash("Printing and saving exercise questions is disabled.");
        return;
      }

      // Allow normal editing shortcuts ONLY inside `[data-allow-copy="true"]`
      if (isAllowedTarget(e.target)) return;

      if (key === "c" || key === "x" || key === "a") {
        e.preventDefault();
        flash("Copying question text is disabled — write your answer inside the compiler.");
      }
    };

    document.addEventListener("copy", onCopyOrCut, true);
    document.addEventListener("cut", onCopyOrCut, true);
    document.addEventListener("contextmenu", onContextMenu, true);
    document.addEventListener("selectstart", onSelectStart, true);
    document.addEventListener("dragstart", onDragStart, true);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("copy", onCopyOrCut, true);
      document.removeEventListener("cut", onCopyOrCut, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
      document.removeEventListener("selectstart", onSelectStart, true);
      document.removeEventListener("dragstart", onDragStart, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [active]);

  const blockProps: Pick<
    React.HTMLAttributes<HTMLElement>,
    "onCopy" | "onCut" | "onContextMenu" | "onDragStart"
  > = {
    onCopy: (e) => {
      if (!isAllowedTarget(e.target)) e.preventDefault();
    },
    onCut: (e) => {
      if (!isAllowedTarget(e.target)) e.preventDefault();
    },
    onContextMenu: (e) => {
      if (!isAllowedTarget(e.target)) e.preventDefault();
    },
    onDragStart: (e) => {
      if (!isAllowedTarget(e.target)) e.preventDefault();
    },
  };

  return { warning, blockProps };
}
