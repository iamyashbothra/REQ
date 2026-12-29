import mongoose from 'mongoose'
import { Router, type NextFunction, type Request, type Response } from 'express'
import { accountGuard, requireAuth } from './authRoutes.js'
import { HttpError } from './httpError.js'
import { User } from './models.js'
import { liveAccountCount, recordPresence } from './presence.js'
import { requireBrowserOrigin } from './security.js'
import type { AuthContext } from './session.js'

const router = Router()
const ADMIN_EMAILS = new Set(['yash.yb.bothra@gmail.com'])
const DAY_MS = 24 * 60 * 60 * 1000

router.use(requireBrowserOrigin, requireAuth)

function asyncRoute(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next)
  }
}

router.post('/ping', asyncRoute(async (req, res) => {
  const userId = accountGuard(req, res)
  const auth = res.locals.auth as AuthContext
  await recordPresence(userId, auth.sessionHash)
  res.json({ ok: true })
}))

router.get('/', asyncRoute(async (req, res) => {
  const userId = accountGuard(req, res)
  const user = await User.findById(userId).select('email').lean()
  if (!user || !ADMIN_EMAILS.has(user.email.toLowerCase())) {
    throw new HttpError(403, 'Admin access required.')
  }

  const now = Date.now()
  const [live, newUsers] = await Promise.all([
    liveAccountCount(),
    User.countDocuments({
      createdAt: mongoose.trusted({ $gte: new Date(now - DAY_MS), $lte: new Date(now) }),
    }),
  ])
  res.set('Cache-Control', 'no-store')
  res.json({ live, newUsers })
}))

export default router
