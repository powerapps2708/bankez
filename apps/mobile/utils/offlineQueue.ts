import { getItem, setItem } from '@/utils/storage';
import { apiRequest, ApiError } from '@/services/apiClient';

const QUEUE_KEY = 'wonderrank:offline_queue';

export type QueuedRequest = {
  id: string;
  path: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  createdAt: number;
};

async function readQueue(): Promise<QueuedRequest[]> {
  const raw = await getItem(QUEUE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueuedRequest[];
  } catch {
    return [];
  }
}

async function writeQueue(items: QueuedRequest[]): Promise<void> {
  await setItem(QUEUE_KEY, JSON.stringify(items));
}

export async function enqueueOfflineRequest(
  req: Omit<QueuedRequest, 'id' | 'createdAt'>,
): Promise<void> {
  const queue = await readQueue();
  queue.push({
    ...req,
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: Date.now(),
  });
  await writeQueue(queue);
}

export async function getOfflineQueueLength(): Promise<number> {
  return (await readQueue()).length;
}

export async function flushOfflineQueue(token: string): Promise<number> {
  const queue = await readQueue();
  if (queue.length === 0) return 0;

  const remaining: QueuedRequest[] = [];
  let flushed = 0;

  for (const item of queue) {
    try {
      await apiRequest(item.path, {
        method: item.method,
        body: item.body,
        token,
        headers: item.headers,
      });
      flushed += 1;
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NETWORK_ERROR') {
        remaining.push(item);
      } else {
        // Drop permanently failed items (e.g. validation) to avoid blocking queue
        flushed += 1;
      }
    }
  }

  await writeQueue(remaining);
  return flushed;
}

export function isNetworkError(err: unknown): boolean {
  return err instanceof ApiError && err.code === 'NETWORK_ERROR';
}
