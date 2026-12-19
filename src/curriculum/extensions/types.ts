export interface KeywordNote {
  term: string
  why: string
}

export interface InterviewCard {
  question: string
  answer: string
  answerHi: string
  keywords: KeywordNote[]
  followUps: string[]
  advancedAnswer?: string
  advancedAnswerHi?: string
}

export interface RealLifeConnection {
  title: string
  titleHi: string
  scenario: string
  scenarioHi: string
  mappings: { real: string; react: string }[]
  takeaway: string
  takeawayHi: string
}

export interface HinglishContent {
  summary: string
  quickExplanation: string
  whatItMeans: string
  whyItExists: string
  whereUsed: string
  exampleNote: string
  deepOverview: string
  deepInternals: string
  performanceNote: string
  interviewTip: string
}

export interface LessonExtension {
  interview: InterviewCard[]
  realLife: RealLifeConnection
  hinglish: HinglishContent
}
