export type TourId = "intro" | "curriculum" | "lesson" | "exercises" | "exercise";

export type TourStep = {
  id: string;
  /** CSS selector (usually `[data-tour="..."]`). Falls back gracefully if absent. */
  target?: string;
  kanji: string;
  title: string;
  /** Short, actionable explanation of WHAT this does, HOW, and WHEN to use it. */
  body: string;
  /** Optional quick tip / micro-demo caption shown inside a subtle callout pill. */
  tip?: string;
  /** Allow the user to click directly inside the spotlighted UI element. */
  allowInteract?: boolean;
  /** Preferred placement relative to the spotlight. Auto-flips if clipped. */
  placement?: "top" | "bottom" | "left" | "right" | "center";
  /** Optional action label for micro-interactive spotlight hint (e.g. "Try clicking it"). */
  actionHint?: string;
};

export type TourDefinition = {
  id: TourId;
  kanji: string;
  title: string;
  subtitle: string;
  steps: TourStep[];
};

export type TourProgress = {
  completed: Record<string, boolean>;
  dismissed: Record<string, boolean>;
};
