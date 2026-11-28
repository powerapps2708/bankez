import { APP_VERSION, config } from '@/constants/config';
import {
  ensureApiEndpoint,
  getActiveApiEndpoint,
  isApiEndpointHealthy,
  markApiEndpointFailed,
} from '@/lib/apiEndpoint';
import type { ApiResponse } from '@/types';

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public retryable = false,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  /** Override default timeout (ms). */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 25_000;
const MAX_NETWORK_RETRIES = 2;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, token, headers: extraHeaders, timeoutMs }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': `WonderRank/${APP_VERSION} (Android)`,
    ...extraHeaders,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Pick a host that works on this network (edge vs railway).
  await ensureApiEndpoint();
  if (!isApiEndpointHealthy()) {
    // Both cloud hosts failed /health — fail immediately instead of multi-minute spin.
    throw new ApiError(
      'WonderRank servers are temporarily offline. Please try again in a few minutes.',
      'SERVICE_UNAVAILABLE',
      503,
      true,
    );
  }
  const wait = timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const init: RequestInit = {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };

  let lastNetworkError: unknown = null;
  let switched = false;

  for (let attempt = 0; attempt <= MAX_NETWORK_RETRIES; attempt++) {
    const base = getActiveApiEndpoint().apiUrl;
    const url = `${base}${path}`;

    try {
      const response = await fetchWithTimeout(url, init, wait);

      let json: ApiResponse<T>;
      try {
        json = (await response.json()) as ApiResponse<T>;
      } catch {
        throw new ApiError(
          `Server returned an invalid response (${response.status})`,
          'INVALID_RESPONSE',
          response.status,
        );
      }

      if (!response.ok || !json.success || json.data === undefined) {
        const fallback = json as unknown as { message?: string; code?: string };
        const msg =
          json.error?.message ?? fallback.message ?? `Request failed (${response.status})`;
        // Dead Railway / missing deployment — don't burn retries spinning.
        if (
          response.status === 404 &&
          /Application not found/i.test(msg)
        ) {
          throw new ApiError(
            'WonderRank servers are temporarily offline. Please try again in a few minutes.',
            'SERVICE_UNAVAILABLE',
            503,
            true,
          );
        }
        throw new ApiError(
          msg,
          json.error?.code ?? fallback.code ?? 'REQUEST_FAILED',
          response.status,
          json.error?.retryable ?? response.status >= 500,
        );
      }

      return json.data;
    } catch (err) {
      if (err instanceof ApiError) throw err;

      lastNetworkError = err;
      const aborted =
        (err instanceof Error && err.name === 'AbortError') ||
        (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError');

      // After first network failure, force re-probe other hosts (edge ↔ railway).
      if (!switched) {
        switched = true;
        await markApiEndpointFailed();
      }

      if (attempt < MAX_NETWORK_RETRIES) {
        await sleep(350 * (attempt + 1));
        continue;
      }

      throw new ApiError(
        aborted
          ? 'Connection timed out on mobile network. Please try again.'
          : 'Cannot reach WonderRank on this network. Try again on mobile data or WiFi.',
        'NETWORK_ERROR',
        0,
        true,
      );
    }
  }

  throw new ApiError(
    lastNetworkError instanceof Error
      ? lastNetworkError.message
      : 'Cannot reach WonderRank on this network.',
    'NETWORK_ERROR',
    0,
    true,
  );
}

/** For UI / debug — which cloud host is active. */
export function getApiHostHint(): string {
  try {
    return getActiveApiEndpoint().id;
  } catch {
    return 'cloud';
  }
}

// Touch config so release bundles keep production constants.
void config.apiUrl;
