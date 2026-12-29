import { exerciseTopics } from "./index";
import type { Difficulty, ExerciseQuestion } from "./types";

export const SOLVED_KEY = "react-dojo:solved-exercises:v1";

export const EXERCISE_XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  Easy: 10,
  Medium: 30,
  Hard: 50,
};

export function getExerciseXp(difficulty: Difficulty): number {
  return EXERCISE_XP_BY_DIFFICULTY[difficulty];
}

export function isExerciseFree(difficulty: Difficulty): boolean {
  return difficulty === "Easy";
}

export const allExercises = exerciseTopics.flatMap((topic) =>
  topic.questions.map((question) => ({ topic, question })),
);

export const exerciseById = new Map(
  allExercises.map((entry) => [entry.question.id, entry]),
);

export function loadSolvedExercises(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SOLVED_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((item): item is string => typeof item === "string" && exerciseById.has(item)),
    );
  } catch {
    return new Set();
  }
}

export function saveSolvedExercises(solved: Set<string>): void {
  try {
    window.localStorage.setItem(SOLVED_KEY, JSON.stringify([...solved]));
  } catch {
    // ignore storage quota errors
  }
}

export function calculateExerciseXp(solved: Set<string>): number {
  let total = 0;
  for (const id of solved) {
    const entry = exerciseById.get(id);
    if (entry) {
      total += getExerciseXp(entry.question.difficulty);
    }
  }
  return total;
}

export function getQuestionById(id: string): ExerciseQuestion | null {
  return exerciseById.get(id)?.question ?? null;
}
