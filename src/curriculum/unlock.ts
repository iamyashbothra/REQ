import { stages, XP_PER_LESSON } from './index'
import type { Stage } from './types'

export const STAGE_UNLOCK_PERCENT = 80

export function getStageLessonIds(stage: Stage): string[] {
  return stage.topics.flatMap(topic => topic.lessons.map(lesson => lesson.id))
}

export function getStageProgress(stageIndex: number, completed: Set<string>) {
  const stage = stages[stageIndex]
  const ids = getStageLessonIds(stage)
  const done = ids.filter(id => completed.has(id)).length
  const total = ids.length
  const unlockRequired = Math.ceil((total * STAGE_UNLOCK_PERCENT) / 100)
  return {
    done,
    total,
    remaining: total - done,
    complete: total > 0 && done === total,
    unlockReady: total > 0 && done >= unlockRequired,
    unlockRequired,
    unlockRemaining: Math.max(0, unlockRequired - done),
    pct: total === 0 ? 0 : Math.round((done / total) * 100),
  }
}

/**
 * Stage 0 is always unlocked; each later stage requires 80% completion of all earlier stages.
 */
export function isStageUnlocked(stageIndex: number, completed: Set<string>): boolean {
  if (stageIndex <= 0) return true
  const previousStageIndex = stageIndex - 1
  return (
    getStageProgress(previousStageIndex, completed).unlockReady &&
    isStageUnlocked(previousStageIndex, completed)
  )
}

export function getFirstLockedRequirement(stageIndex: number, completed: Set<string>) {
  for (let i = 0; i < stageIndex; i++) {
    const progress = getStageProgress(i, completed)
    if (!progress.unlockReady) {
      return {
        blockingStageIndex: i,
        blockingStage: stages[i],
        ...progress,
      }
    }
  }
  return null
}

export function getCumulativeUnlockXP(stageIndex: number, completed: Set<string>) {
  const requirements = stages.slice(0, stageIndex).map((_, index) => {
    const progress = getStageProgress(index, completed)
    const requiredXP = progress.unlockRequired * XP_PER_LESSON
    const remainingXP = progress.unlockRemaining * XP_PER_LESSON
    return {
      requiredXP,
      earnedXP: requiredXP - remainingXP,
      remainingXP,
    }
  })

  return requirements.reduce(
    (total, requirement) => ({
      requiredXP: total.requiredXP + requirement.requiredXP,
      earnedXP: total.earnedXP + requirement.earnedXP,
      remainingXP: total.remainingXP + requirement.remainingXP,
    }),
    { requiredXP: 0, earnedXP: 0, remainingXP: 0 },
  )
}

export function getHighestUnlockedStage(completed: Set<string>): number {
  let highest = 0
  for (let i = 1; i < stages.length; i++) {
    if (isStageUnlocked(i, completed)) highest = i
    else break
  }
  return highest
}
