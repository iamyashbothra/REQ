export type Difficulty = "Easy" | "Medium" | "Hard";

export type ExerciseQuestion = {
  id: string;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  code: string;
  solution?: string;
  expectedOutput: string;
  explanation: string;
  tags: string[];
  source: string;
};

export type ExerciseTopic = {
  id: string;
  number: string;
  title: string;
  summary: string;
  questions: ExerciseQuestion[];
};
