// Create a KV client that supports Marketplace REDIS_URL and falls back to REST API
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

export async function kvSet(key: string, value: string, ttlSeconds?: number): Promise<void> {
  if (redis) {
    if (ttlSeconds) {
      await redis.set(key, value, 'EX', ttlSeconds);
    } else {
      await redis.set(key, value);
    }
    return;
  }
  if (ttlSeconds) {
    await vercelKv.set(key, value, { ex: ttlSeconds });
  } else {
    await vercelKv.set(key, value);
  }
}

export async function kvGet(key: string): Promise<string | null> {
  if (redis) {
    return (await redis.get(key)) as string | null;
  }
  const v = (await vercelKv.get<string>(key)) ?? null;
  return v;
}
