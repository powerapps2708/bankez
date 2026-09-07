import { config } from '@/constants/config';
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
};

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, token, headers: extraHeaders }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extraHeaders,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${config.apiUrl}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Cannot reach API at ${config.apiUrl}. Start the server: npm run api`,
      'NETWORK_ERROR',
      0,
      true,
    );
  }

  let json: ApiResponse<T>;
  try {
    json = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(
      `API returned invalid JSON (${response.status})`,
      'INVALID_RESPONSE',
      response.status,
    );
  }

  if (!response.ok || !json.success || json.data === undefined) {
    // Errors Fastify itself produces (unhandled throws, bad routes, body parse
    // failures) use a different shape to our own, so fall back to theirs
    // rather than reporting a useless "Request failed".
    const fallback = json as unknown as { message?: string; code?: string };
    throw new ApiError(
      json.error?.message ?? fallback.message ?? `Request failed (${response.status})`,
      json.error?.code ?? fallback.code ?? 'REQUEST_FAILED',
      response.status,
      json.error?.retryable ?? response.status >= 500,
    );
  }

  return json.data;
}
