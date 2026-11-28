import { ensureRedis, redis } from './redis.js';

const TTL_SECONDS = 86_400;
const memory = new Map<string, { expiresAt: number; payload: string }>();

function memKey(userId: string, key: string) {
  return `${userId}:${key}`;
}

function memGet(userId: string, key: string): string | null {
  const row = memory.get(memKey(userId, key));
  if (!row) return null;
  if (Date.now() > row.expiresAt) {
    memory.delete(memKey(userId, key));
    return null;
  }
  return row.payload;
}

function memSet(userId: string, key: string, payload: string) {
  memory.set(memKey(userId, key), {
    expiresAt: Date.now() + TTL_SECONDS * 1000,
    payload,
  });
}

export async function getIdempotencyResponse<T>(
  userId: string,
  key: string,
): Promise<T | null> {
  if (await ensureRedis()) {
    const cached = await redis!.get(`idempotency:${userId}:${key}`);
    return cached ? (JSON.parse(cached) as T) : null;
  }
  const cached = memGet(userId, key);
  return cached ? (JSON.parse(cached) as T) : null;
}

export async function storeIdempotencyResponse(
  userId: string,
  key: string,
  response: unknown,
): Promise<void> {
  const payload = JSON.stringify(response);
  if (await ensureRedis()) {
    await redis!.set(`idempotency:${userId}:${key}`, payload, 'EX', TTL_SECONDS);
    return;
  }
  memSet(userId, key, payload);
}

export function getIdempotencyKey(request: { headers: Record<string, unknown> }): string | null {
  const raw = request.headers['idempotency-key'];
  return typeof raw === 'string' && raw.length > 0 ? raw : null;
}
