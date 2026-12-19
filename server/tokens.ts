import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { env } from './env.js'

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url')
}

export function tokenHash(token: string): string {
  return createHmac('sha256', env.sessionSecret).update(token).digest('hex')
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}
