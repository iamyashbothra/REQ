import type { TourProgress } from "./types";

const STORAGE_PREFIX = "react-dojo:tours:v1:";

const emptyProgress = (): TourProgress => ({
  completed: {},
  dismissed: {},
});

export function loadTourProgress(userId: string): TourProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + userId);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<TourProgress>;
    return {
      completed:
        parsed && typeof parsed.completed === "object" && parsed.completed
          ? parsed.completed
          : {},
      dismissed:
        parsed && typeof parsed.dismissed === "object" && parsed.dismissed
          ? parsed.dismissed
          : {},
    };
  } catch {
    return emptyProgress();
  }
}

export function saveTourProgress(userId: string, progress: TourProgress): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify(progress));
  } catch {
    /* ignore storage quota errors */
  }
}
