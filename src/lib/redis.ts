import { Redis } from '@upstash/redis'

export const redis = new Redis({
  url: process.env.REDIS_URL!,
  token: process.env.REDIS_TOKEN!,
})

export const LOCK_TTL_MS = 5000 // 5 seconds

export async function acquireLock(key: string): Promise<boolean> {
  const lockKey = `lock:${key}`
  const result = await redis.set(lockKey, '1', {
    nx: true,
    px: LOCK_TTL_MS,
  })
  return result === 'OK'
}

export async function releaseLock(key: string): Promise<void> {
  const lockKey = `lock:${key}`
  await redis.del(lockKey)
}
