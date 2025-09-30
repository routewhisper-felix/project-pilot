import IORedis from 'ioredis';
import { kv as vercelKv } from '@vercel/kv';

let redis: IORedis.Redis | null = null;
if (process.env.REDIS_URL) {
  redis = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: false,
    lazyConnect: true,
  });
}

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSec: number };

export async function assertRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const bucketKey = `rl:${key}`;
  const now = Math.floor(Date.now() / 1000);

  if (redis) {
    const count = await redis.incr(bucketKey);
    if (count === 1) await redis.expire(bucketKey, windowSeconds);
    if (count > maxRequests) {
      const ttl = await redis.ttl(bucketKey);
      return { allowed: false, retryAfterSec: Math.max(ttl, 1) };
    }
    return { allowed: true };
  }

  // Fallback to Vercel KV REST
  const count = (await vercelKv.incr(bucketKey)) ?? 0;
  if (count === 1) await vercelKv.expire(bucketKey, windowSeconds);
  if (count > maxRequests) {
    // No TTL read in REST; approximate full window
    return { allowed: false, retryAfterSec: windowSeconds };
  }
  return { allowed: true };
}


