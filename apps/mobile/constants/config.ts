/**
 * WonderRank API endpoints for Play Store builds.
 *
 * Free stack: Render web service + Neon Postgres.
 * Cloudflare Workers reverse-proxy helps on some Indian carriers.
 * Direct Render URL is the primary origin (Railway trial ended).
 */
export const APP_VERSION = '0.1.38';

/** Cloudflare Workers reverse-proxy → Render. */
export const EDGE_API_ORIGIN = 'https://wonderrank-api.bramble-cathedral.workers.dev';
/** Render free web service (spins down after idle — first request can take ~60s). */
export const RENDER_API_ORIGIN = 'https://wonderrank-api.onrender.com';
/** Legacy Railway host — kept last as a dead fallback until DNS is cleaned up. */
export const RAILWAY_API_ORIGIN = 'https://wonderrank-api-production.up.railway.app';

export const PROD_API_URL = `${EDGE_API_ORIGIN}/v1`;

export const API_CANDIDATES = [
  // Prefer Render directly — Cloudflare edge still needs a redeploy to leave Railway.
  { id: 'render', apiUrl: `${RENDER_API_ORIGIN}/v1` },
  { id: 'edge', apiUrl: `${EDGE_API_ORIGIN}/v1` },
  { id: 'railway', apiUrl: `${RAILWAY_API_ORIGIN}/v1` },
] as const;

export type ApiCandidateId = (typeof API_CANDIDATES)[number]['id'];

const allowLocal = process.env.EXPO_PUBLIC_ALLOW_LOCAL === 'true';

function pickApiUrl(): string {
  if (!allowLocal) return PROD_API_URL;
  const local = process.env.EXPO_PUBLIC_API_URL;
  if (local && local.length > 0) return local;
  return 'http://127.0.0.1:3000/v1';
}

export const config = {
  apiUrl: pickApiUrl(),
  homeStaleTimeMs: 5 * 60_000,
  authTokenKey: 'wonderrank.auth.token',
  authUserKey: 'wonderrank.auth.user',
  lastNameKey: 'wonderrank.auth.lastName',
  guestDeviceKey: 'wonderrank.auth.guestDevice',
  lastEmailKey: 'wonderrank.auth.lastEmail',
  apiEndpointKey: 'wonderrank.api.endpoint',
} as const;
