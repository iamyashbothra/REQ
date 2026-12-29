import { redis } from './redis.js'

const LIVE_KEY = 'dojo:presence:accounts:live'
const LIVE_MS = 60_000

function sessionMember(userId: string, sessionHash: string): string {
  return `${userId}:${sessionHash}`
}

export async function recordPresence(userId: string, sessionHash: string): Promise<void> {
  const now = Date.now()
  const results = await redis.multi()
    .zadd(LIVE_KEY, now, sessionMember(userId, sessionHash))
    .zremrangebyscore(LIVE_KEY, '-inf', now - LIVE_MS)
    .expire(LIVE_KEY, Math.ceil(LIVE_MS / 1000) + 30)
    .exec()
  const error = results?.find(([err]) => err)?.[0]
  if (!results || error) throw error ?? new Error('Could not record presence.')
}

export async function removeLiveSession(userId: string, sessionHash: string): Promise<void> {
  await redis.zrem(LIVE_KEY, sessionMember(userId, sessionHash))
}

export async function liveAccountCount(): Promise<number> {
  const results = await redis.multi()
    .zremrangebyscore(LIVE_KEY, '-inf', Date.now() - LIVE_MS)
    .zrange(LIVE_KEY, 0, -1)
    .exec()
  const error = results?.find(([err]) => err)?.[0]
  if (!results || error) throw error ?? new Error('Could not read presence.')
  const sessions = results[1][1] as string[]
  return new Set(sessions.map((member) => member.split(':', 1)[0])).size
}
