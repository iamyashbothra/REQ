import { stage1Extensions } from './stage1'
import { stage2Extensions } from './stage2'
import { stage3Extensions } from './stage3'
import { stage4Extensions } from './stage4'
import { stage5Extensions } from './stage5'
import { stage6Extensions } from './stage6'
import type { LessonExtension } from './types'

export const lessonExtensions: Record<string, LessonExtension> = {
  ...stage1Extensions,
  ...stage2Extensions,
  ...stage3Extensions,
  ...stage4Extensions,
  ...stage5Extensions,
  ...stage6Extensions,
}

export function getLessonExtension(id: string): LessonExtension | undefined {
  return lessonExtensions[id]
}
