import type { CookieOptions, Response } from 'express'
import { env } from './env.js'

export const ACCESS_TTL_SEC = 60 * 60
export const REFRESH_TTL_SEC = 60 * 60 * 24 * 14
export const PENDING_TTL_SEC = 60 * 60 * 24

const base: CookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: 'lax',
}

export function setSessionCookies(res: Response, sid: string, rid: string): void {
  res.cookie('dojo_sid', sid, { ...base, path: '/', maxAge: ACCESS_TTL_SEC * 1000 })
  res.cookie('dojo_rid', rid, { ...base, path: '/api/auth', maxAge: REFRESH_TTL_SEC * 1000 })
}

export function clearSessionCookies(res: Response): void {
  res.clearCookie('dojo_sid', { ...base, path: '/' })
  res.clearCookie('dojo_rid', { ...base, path: '/api/auth' })
  res.clearCookie('dojo_precsrf', { ...base, path: '/api/auth' })
}

export function setPreCsrfCookie(res: Response, token: string): void {
  res.cookie('dojo_precsrf', token, { ...base, path: '/api/auth', maxAge: 30 * 60 * 1000 })
}
