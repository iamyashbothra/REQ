import type { Request, Response } from 'express'
import { ACCESS_TTL_SEC, REFRESH_TTL_SEC, clearSessionCookies, setSessionCookies } from './cookies.js'
import { HttpError } from './httpError.js'
import { removeLiveSession } from './presence.js'
import * as store from './redis.js'
import { randomToken, safeEqual, tokenHash } from './tokens.js'

export type SessionRecord = {
  userId: string
  csrfToken: string
  refreshHash: string
}

export type AuthContext = SessionRecord & { sessionHash: string }

type RefreshRecord = {
  userId: string
  sessionHash: string
}

function cookieValue(req: Request, name: string): string {
  const value = req.cookies?.[name]
  return typeof value === 'string' ? value : ''
}

export async function createSession(res: Response, userId: string): Promise<AuthContext> {
  const sid = randomToken()
  const rid = randomToken()
  const csrfToken = randomToken()
  const sessionHash = tokenHash(sid)
  const refreshHash = tokenHash(rid)
  const session: SessionRecord = { userId, csrfToken, refreshHash }
  const refresh: RefreshRecord = { userId, sessionHash }
  await store.setExMany([
    { name: `session:${sessionHash}`, value: JSON.stringify(session), seconds: ACCESS_TTL_SEC },
    { name: `refresh:${refreshHash}`, value: JSON.stringify(refresh), seconds: REFRESH_TTL_SEC },
  ])
  setSessionCookies(res, sid, rid)
  return { userId, csrfToken, refreshHash, sessionHash }
}

export async function readSession(req: Request, checkCsrf: boolean): Promise<AuthContext | null> {
  const sid = cookieValue(req, 'dojo_sid')
  if (!sid || sid.length > 200) return null
  const sessionHash = tokenHash(sid)
  const raw = await store.get(`session:${sessionHash}`)
  if (!raw) return null
  let session: SessionRecord
  try {
    session = JSON.parse(raw) as SessionRecord
  } catch {
    await store.del(`session:${sessionHash}`)
    return null
  }
  if (!/^[a-f0-9]{24}$/i.test(session.userId) || !session.csrfToken || !session.refreshHash) return null
  if (checkCsrf) {
    const header = req.get('x-csrf-token') ?? ''
    if (!header || header.length > 200 || !safeEqual(header, session.csrfToken)) {
      throw new HttpError(403, 'Request blocked. Refresh the page and try again.')
    }
  }
  await store.expire(`session:${sessionHash}`, ACCESS_TTL_SEC)
  return { ...session, sessionHash }
}

export async function destroySession(auth: AuthContext, res: Response): Promise<void> {
  await store.del(`session:${auth.sessionHash}`, `refresh:${auth.refreshHash}`)
  await removeLiveSession(auth.userId, auth.sessionHash)
  clearSessionCookies(res)
}

export async function rotateRefresh(req: Request, res: Response): Promise<AuthContext | null> {
  const rid = cookieValue(req, 'dojo_rid')
  if (!rid || rid.length > 200) return null
  const refreshHash = tokenHash(rid)
  const raw = await store.getdel(`refresh:${refreshHash}`)
  if (!raw) return null
  let record: RefreshRecord
  try {
    record = JSON.parse(raw) as RefreshRecord
  } catch {
    return null
  }
  if (!/^[a-f0-9]{24}$/i.test(record.userId)) return null
  await store.del(`session:${record.sessionHash}`)
  await removeLiveSession(record.userId, record.sessionHash)
  return createSession(res, record.userId)
}
