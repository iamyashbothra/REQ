import { stage1 } from './stage1-foundations'
import { stage2 } from './stage2-core'
import { stage3 } from './stage3-intermediate'
import { stage4 } from './stage4-advanced'
import { stage5 } from './stage5-expert'
import { stage6 } from './stage6-professional'
import { builds } from './builds'
import type { FlatLesson, Stage } from './types'

export const stages: Stage[] = [stage1, stage2, stage3, stage4, stage5, stage6]

export { builds }

export const XP_PER_LESSON = 25

export const flatLessons: FlatLesson[] = []
export const lessonById = new Map<string, FlatLesson>()

stages.forEach((stage, stageIndex) => {
  let lessonIndexInStage = 0
  stage.topics.forEach((topic, topicIndex) => {
    topic.lessons.forEach((lesson, lessonIndexInTopic) => {
      const entry: FlatLesson = {
        lesson,
        topic,
        stage,
        stageIndex,
        topicIndex,
        lessonIndexInTopic,
        lessonIndexInStage,
        globalIndex: flatLessons.length,
      }
      flatLessons.push(entry)
      lessonById.set(lesson.id, entry)
      lessonIndexInStage++
    })
  })
})

export const TOTAL_LESSONS = flatLessons.length
export const TOTAL_TOPICS = stages.reduce((sum, stage) => sum + stage.topics.length, 0)

export interface BeltInfo {
  name: string
  color: string
  threshold: number
  stageIndex: number
}

// Compute belt thresholds proportionally so each stage corresponds to earning its belt
export const belts: BeltInfo[] = (() => {
  let running = 0
  return stages.map((stage, stageIndex) => {
    const info: BeltInfo = {
      name: stage.beltName,
      color: stage.beltColor,
      threshold: stageIndex === 0 ? 0 : running * XP_PER_LESSON,
      stageIndex,
    }
    running += stage.topics.reduce((sum, topic) => sum + topic.lessons.length, 0)
    return info
  })
})()

export function getStageLessonCount(stage: Stage): number {
  return stage.topics.reduce((sum, topic) => sum + topic.lessons.length, 0)
}
