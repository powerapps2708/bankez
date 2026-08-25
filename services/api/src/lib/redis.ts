import Redis from 'ioredis';

const url = process.env.REDIS_URL ?? 'redis://localhost:6379';

export const redis = new Redis(url, {
  maxRetriesPerRequest: 1,
  lazyConnect: true,
});

let connected = false;

export async function ensureRedis(): Promise<boolean> {
  if (connected) return true;
  try {
    await redis.connect();
    connected = true;
    return true;
  } catch {
    return false;
  }
}
