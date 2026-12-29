import type { ExerciseTopic } from "./types";
import { fixBugQuestions } from "./data/fix-a-bug";
import { createFeatureQuestions } from "./data/create-a-feature";
import { guessOutputQuestions } from "./data/guess-the-output";

export type { Difficulty, ExerciseQuestion, ExerciseTopic } from "./types";

export const exerciseTopics: ExerciseTopic[] = [
  {
    id: "exercise-fix",
    number: "01",
    title: "Fix a bug",
    summary:
      "Senior-level debugging drills drawn from React 19 docs, GitHub issues, and real production incidents.",
    questions: fixBugQuestions,
  },
  {
    id: "exercise-feature",
    number: "02",
    title: "Create a feature",
    summary:
      "Design and implement resilient, race-free, accessible React 19 primitives, hooks, and UI systems.",
    questions: createFeatureQuestions,
  },
  {
    id: "exercise-output",
    number: "03",
    title: "Guess the output",
    summary:
      "Mind-bending render, Fiber, closure, effect, transition, and portal execution traces. Predict before revealing.",
    questions: guessOutputQuestions,
  },
];
