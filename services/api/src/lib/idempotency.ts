import { ensureRedis, redis } from './redis.js';

const TTL_SECONDS = 86_400;

export async function getIdempotencyResponse<T>(
  userId: string,
  key: string,
): Promise<T | null> {
  if (!(await ensureRedis())) return null;
  const cached = await redis.get(`idempotency:${userId}:${key}`);
  return cached ? (JSON.parse(cached) as T) : null;
}

export async function storeIdempotencyResponse(
  userId: string,
  key: string,
  response: unknown,
): Promise<void> {
  if (!(await ensureRedis())) return;
  await redis.set(`idempotency:${userId}:${key}`, JSON.stringify(response), 'EX', TTL_SECONDS);
}

export function getIdempotencyKey(request: { headers: Record<string, unknown> }): string | null {
  const raw = request.headers['idempotency-key'];
  return typeof raw === 'string' && raw.length > 0 ? raw : null;
}
