import Redis from 'ioredis';

/**
 * Redis is optional on free hosts (Render/Neon).
 * When REDIS_URL is unset/empty, or connection fails, callers get false
 * and should fall back to in-memory / no-op.
 */
const url = (process.env.REDIS_URL ?? '').trim();
const disabled = !url || process.env.DISABLE_REDIS === '1';

export const redis = disabled
  ? null
  : new Redis(url, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

let connected = false;
let gaveUp = disabled;

export async function ensureRedis(): Promise<boolean> {
  if (gaveUp || !redis) return false;
  if (connected) return true;
  try {
    await redis.connect();
    connected = true;
    return true;
  } catch {
    gaveUp = true;
    return false;
  }
}
