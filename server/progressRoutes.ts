import { Router, type NextFunction, type Request, type Response } from 'express'
import { accountGuard, requireAuth } from './authRoutes.js'
import { HttpError } from './httpError.js'
import { emptyProgress, Progress, type ProgressShape } from './models.js'
import * as store from './redis.js'
import { limit, parseBody, progressSchema, requireBrowserOrigin, uniqueIds } from './security.js'

const router = Router()
router.use(requireBrowserOrigin)
router.use(requireAuth)

function asyncRoute(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next)
  }
}

function cacheName(userId: string): string {
  return `cache:progress:${userId}`
}

function toProgress(doc: {
  completedLessonIds?: string[]
  bookmarkedLessonIds?: string[]
  depth?: string
  language?: string
}): ProgressShape {
  const parsed = progressSchema.safeParse({
    completedLessonIds: doc.completedLessonIds ?? [],
    bookmarkedLessonIds: doc.bookmarkedLessonIds ?? [],
    depth: doc.depth ?? 'quick',
    language: doc.language ?? 'en',
  })
  return parsed.success ? parsed.data : emptyProgress()
}

async function loadProgress(userId: string): Promise<ProgressShape> {
  const cached = await store.get(cacheName(userId))
  if (cached) {
    try {
      return parseBody(progressSchema, JSON.parse(cached) as unknown)
    } catch {
      await store.del(cacheName(userId))
    }
  }
  const doc = await Progress.findOne({ userId }).lean()
  const progress = doc ? toProgress(doc) : emptyProgress()
  await store.setEx(cacheName(userId), JSON.stringify(progress), 60)
  return progress
}

router.get('/', asyncRoute(async (req, res) => {
  const userId = accountGuard(req, res)
  res.json(await loadProgress(userId))
}))

router.put('/', asyncRoute(async (req, res) => {
  const userId = accountGuard(req, res)
  await limit(`progress:${userId}`, 120, 60)
  const parsed = parseBody(progressSchema, req.body)
  const progress: ProgressShape = {
    completedLessonIds: uniqueIds(parsed.completedLessonIds),
    bookmarkedLessonIds: uniqueIds(parsed.bookmarkedLessonIds),
    depth: parsed.depth,
    language: parsed.language,
  }
  await Progress.findOneAndUpdate({ userId }, { $set: progress }, { upsert: true, new: true })
  await store.del(cacheName(userId))
  res.json(progress)
}))

router.use((_req, _res, next) => {
  next(new HttpError(404, 'Not found.'))
})

export default router
