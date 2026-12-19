/**
 * Presence tracking — live visitor count + today's unique visitors.
 *
 * Strategy:
 *   Live users  → Redis sorted set  dojo:presence:live
 *                 Each ping adds the visitor token with score = (now + 45s).
 *                 "Live" = members whose score > now.
 *                 Stale entries are pruned on every read/write.
 *
 *   Daily uniques → Redis HyperLogLog  dojo:presence:daily:<YYYY-MM-DD>
 *                   TTL = 49 h so the key survives a full day plus a margin.
 *                   HLL gives ~0.8% error but uses only ~12 KB regardless
 *                   of cardinality — perfect for this use case.
 *
 *   Visitor token → stored in a session cookie (httpOnly=false so JS can
 *                   read it for the ping) or we just generate one per request
 *                   if none is present, returned in the response.
 *                   We use a simple short random ID, NOT the auth session.
 */

import { randomBytes } from 'node:crypto'
import { Router, type Request, type Response } from 'express'
import { redis } from './redis.js'

const router = Router()

const LIVE_TTL_SEC = 45          // visitor considered live for 45 s after last ping
const PING_WINDOW_SEC = 30       // clients ping every 30 s
const DAILY_TTL_SEC = 49 * 3600  // keep daily HLL for 49 hours

function liveKey(): string {
  return 'dojo:presence:live'
}

function dailyKey(): string {
  const d = new Date().toISOString().slice(0, 10) // YYYY-MM-DD in UTC
  return `dojo:presence:daily:${d}`
}

function tokenFromReq(req: Request): string {
  const cookie = req.cookies?.dojo_vis
  if (typeof cookie === 'string' && /^[A-Za-z0-9_-]{12,40}$/.test(cookie)) return cookie
  return randomBytes(16).toString('base64url')
}

function setVisitorCookie(res: Response, token: string): void {
  res.cookie('dojo_vis', token, {
    httpOnly: false,          // JS needs to read it for pings
    secure: false,            // allow http in dev; override in prod via COOKIE_SECURE
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 3600 * 1000,
  })
}

/** POST /api/presence/ping — called every PING_WINDOW_SEC from the browser */
router.post('/ping', async (req: Request, res: Response) => {
  const token = tokenFromReq(req)
  setVisitorCookie(res, token)

  const now = Math.floor(Date.now() / 1000)
  const expireAt = now + LIVE_TTL_SEC

  const multi = redis.multi()
  // Add/refresh this visitor in the live sorted set
  multi.zadd(liveKey(), expireAt, token)
  // Prune stale entries (score < now)
  multi.zremrangebyscore(liveKey(), '-inf', now - 1)
  // Record in today's HyperLogLog
  multi.pfadd(dailyKey(), token)
  // Ensure daily key has correct TTL
  multi.expire(dailyKey(), DAILY_TTL_SEC)
  await multi.exec()

  res.json({ ok: true })
})

/** GET /api/presence — returns live count + today's unique visitor count */
router.get('/', async (_req: Request, res: Response) => {
  const now = Math.floor(Date.now() / 1000)

  // Prune stale entries, then count
  const multi = redis.multi()
  multi.zremrangebyscore(liveKey(), '-inf', now - 1)
  multi.zcard(liveKey())
  multi.pfcount(dailyKey())
  const results = await multi.exec()

  const live = typeof results?.[1]?.[1] === 'number' ? (results[1][1] as number) : 0
  const today = typeof results?.[2]?.[1] === 'number' ? (results[2][1] as number) : 0

  // Cache-Control: short cache so CDN doesn't serve stale data
  res.set('Cache-Control', 'public, max-age=20')
  res.json({ live, today })
})

export default router
export { PING_WINDOW_SEC }
