import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { env } from './env.js'
import { HttpError } from './httpError.js'
import * as store from './redis.js'
import { safeEqual, tokenHash } from './tokens.js'

const unsafeKey = /^(?:__proto__|prototype|constructor)$/

export function rejectUnsafeInput(value: unknown): void {
  if (!value || typeof value !== 'object') return
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (key.includes('\0') || key.startsWith('$') || key.includes('.') || unsafeKey.test(key)) {
      throw new HttpError(400, 'Invalid request.')
    }
    rejectUnsafeInput((value as Record<string, unknown>)[key])
  }
}

export function clientIp(req: Request): string {
  const remote = req.socket.remoteAddress || ''
  const loopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1'
  const forwarded = loopback ? req.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '' : ''
  const raw = forwarded || remote || 'unknown'
  return raw.replace(/[^0-9a-fA-F:.]/g, '').slice(0, 64) || 'unknown'
}

export function requireBrowserOrigin(req: Request, _res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next()
    return
  }
  const origin = req.get('origin')
  if (!origin || !env.origins.has(origin)) {
    next(new HttpError(403, 'Request blocked.'))
    return
  }
  next()
}

export async function limit(bucket: string, max: number, windowSec: number): Promise<void> {
  const result = await store.takeSlot(bucket, max, windowSec)
  if (!result.allowed) {
    throw new HttpError(429, 'Too many attempts. Wait a few minutes and try again.', result.retryAfter)
  }
}

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body)
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? 'Check the form and try again.'
    if (message.length > 120 || /[<>]/.test(message)) {
      throw new HttpError(400, 'Check the form and try again.')
    }
    throw new HttpError(400, message)
  }
  return result.data
}

export async function issuePreCsrf(token: string): Promise<void> {
  await store.setEx(`precsrf:${tokenHash(token)}`, '1', 30 * 60)
}

export async function assertPreCsrf(req: Request): Promise<void> {
  const header = req.get('x-csrf-token') ?? ''
  const cookie = typeof req.cookies?.dojo_precsrf === 'string' ? req.cookies.dojo_precsrf : ''
  if (!header || !cookie || header.length > 200 || !safeEqual(header, cookie)) {
    throw new HttpError(403, 'Request blocked. Refresh the page and try again.')
  }
  const known = await store.exists(`precsrf:${tokenHash(header)}`)
  if (!known) throw new HttpError(403, 'Request blocked. Refresh the page and try again.')
}

const credentials = z.object({
  email: z
    .string()
    .trim()
    .max(254, 'Enter a valid email.')
    .email('Enter a valid email.')
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(10, 'Use at least 10 characters.')
    .max(72, 'Password is too long.')
    .regex(/\p{L}/u, 'Include a letter in your password.')
    .regex(/[0-9]/, 'Include a number in your password.'),
}).strict().superRefine((value, ctx) => {
  if (value.password.toLowerCase() === value.email) {
    ctx.addIssue({ code: 'custom', message: 'Password cannot match your email.' })
  }
})

const lessonId = z.string().regex(/^[a-z0-9-]{1,80}$/i, 'Invalid lesson.')

export const progressSchema = z.object({
  completedLessonIds: z.array(lessonId).max(400),
  bookmarkedLessonIds: z.array(lessonId).max(400),
  depth: z.enum(['quick', 'deep', 'interview']),
  language: z.enum(['en', 'hi']),
}).strict()

export const credentialsSchema = credentials

export const googleAuthSchema = z.object({
  idToken: z.string().min(50, 'Invalid Google token.').max(4096, 'Invalid Google token.'),
}).strict()

export function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)]
}
