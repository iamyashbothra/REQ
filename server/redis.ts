import { Redis } from 'ioredis'
import { env } from './env.js'

export const redis = new Redis(env.redisUrl, {
  maxRetriesPerRequest: 2,
  connectTimeout: 10_000,
  enableReadyCheck: true,
})

const prefix = 'dojo:'

export function key(name: string): string {
  return prefix + name
}

export async function get(name: string): Promise<string | null> {
  return redis.get(key(name))
}

export async function getdel(name: string): Promise<string | null> {
  return redis.getdel(key(name))
}

export async function setEx(name: string, value: string, seconds: number): Promise<void> {
  await redis.set(key(name), value, 'EX', seconds)
}

export async function del(...names: string[]): Promise<void> {
  if (names.length === 0) return
  await redis.del(...names.map(key))
}

export async function exists(name: string): Promise<boolean> {
  return (await redis.exists(key(name))) === 1
}

export async function expire(name: string, seconds: number): Promise<void> {
  await redis.expire(key(name), seconds)
}

export async function setExMany(
  entries: Array<{ name: string; value: string; seconds: number }>,
): Promise<void> {
  const multi = redis.multi()
  for (const entry of entries) {
    multi.set(key(entry.name), entry.value, 'EX', entry.seconds)
  }
  await multi.exec()
}

export async function clearSlot(name: string): Promise<void> {
  await redis.del(key(`rl:${name}`))
}

export async function slotCount(name: string): Promise<number> {
  const raw = await redis.get(key(`rl:${name}`))
  const count = raw ? Number(raw) : 0
  return Number.isFinite(count) ? count : 0
}

export async function takeSlot(
  name: string,
  limit: number,
  windowSec: number,
): Promise<{ allowed: boolean; retryAfter: number }> {
  const slot = key(`rl:${name}`)
  const count = await redis.incr(slot)
  let ttl = await redis.ttl(slot)
  if (count === 1 || ttl < 0) {
    await redis.expire(slot, windowSec)
    ttl = windowSec
  }
  if (count > limit) return { allowed: false, retryAfter: ttl }
  return { allowed: true, retryAfter: 0 }
}
