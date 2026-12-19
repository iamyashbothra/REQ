import type { ProgressPayload } from './api'
import { lessonById } from '../curriculum'

const completedKey = 'react-dojo:completed:v2'
const bookmarksKey = 'react-dojo:bookmarks:v2'
const depthKey = 'react-dojo:depth:v2'
const languageKey = 'react-dojo:language:v1'

function readIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && lessonById.has(item))
  } catch {
    return []
  }
}

export function readLegacyProgress(): ProgressPayload | null {
  const completedLessonIds = readIds(completedKey)
  const bookmarkedLessonIds = readIds(bookmarksKey)
  let depth: ProgressPayload['depth'] = 'quick'
  let language: ProgressPayload['language'] = 'en'
  try {
    const storedDepth = localStorage.getItem(depthKey)
    if (storedDepth === 'deep' || storedDepth === 'quick' || storedDepth === 'interview') depth = storedDepth
    const storedLanguage = localStorage.getItem(languageKey)
    if (storedLanguage === 'en' || storedLanguage === 'hi') language = storedLanguage
  } catch {
    return null
  }
  if (
    completedLessonIds.length === 0 &&
    bookmarkedLessonIds.length === 0 &&
    depth === 'quick' &&
    language === 'en'
  ) {
    return null
  }
  return { completedLessonIds, bookmarkedLessonIds, depth, language }
}

export function clearLegacyProgress(): void {
  try {
    localStorage.removeItem(completedKey)
    localStorage.removeItem(bookmarksKey)
    localStorage.removeItem(depthKey)
    localStorage.removeItem(languageKey)
  } catch {
    // Ignore storage failures. Server progress remains the account record.
  }
}
