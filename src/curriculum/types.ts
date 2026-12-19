export type LessonLevel =
  | 'Beginner'
  | 'Core'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert'
  | 'Professional'

export type InteractiveLabId =
  | 'counter'
  | 'controlled-input'
  | 'context-theme'
  | 'key-reorder'
  | 'reducer-cart'
  | 'transition-filter'

export interface CodeExample {
  title: string
  code: string
  language?: 'tsx' | 'ts' | 'jsx' | 'js' | 'bash' | 'json' | 'css' | 'html' | 'text'
  explanation: string
  walkthrough?: string[]
}

export interface MistakeItem {
  title: string
  wrong?: string
  right?: string
  why: string
}

export interface InterviewQuestion {
  q: string
  a: string
}

export interface PracticeScenario {
  title: string
  challenge: string
  prompt: string
  solution: string
  tradeoffs: string[]
}

export interface DocReference {
  label: string
  url: string
}

export interface LessonQuick {
  explanation: string
  whatItMeans: string
  whyItExists: string
  whereUsed: string
  example: CodeExample
}

export interface LessonDeep {
  overview: string[]
  internals: string[]
  examples: CodeExample[]
  mistakes: MistakeItem[]
  bestPractices: string[]
  realWorld: string[]
  performance: string
  whenToUse: {
    use: string[]
    avoid: string[]
  }
  interviewQuestions: InterviewQuestion[]
  insights: string[]
  practiceScenarios?: PracticeScenario[]
}

export interface Lesson {
  id: string
  title: string
  level: LessonLevel
  readTime: string
  summary: string
  prerequisites?: string[]
  related?: string[]
  interactive?: InteractiveLabId
  quick: LessonQuick
  deep: LessonDeep
  docs: DocReference[]
}

export interface Topic {
  id: string
  title: string
  summary: string
  lessons: Lesson[]
}

export interface Stage {
  id: string
  name: string
  shortName: string
  kanji: string
  beltName: string
  beltColor: string
  intro: string
  levelLabel: string
  topics: Topic[]
}

export interface BuildProject {
  id: string
  title: string
  stage: string
  difficulty: LessonLevel
  description: string
  skills: string[]
}

export interface FlatLesson {
  lesson: Lesson
  topic: Topic
  stage: Stage
  stageIndex: number
  topicIndex: number
  lessonIndexInTopic: number
  lessonIndexInStage: number
  globalIndex: number
}
