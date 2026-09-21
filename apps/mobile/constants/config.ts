/**
 * WonderRank API endpoints for Play Store builds.
 *
 * Indian mobile carriers often block `*.up.railway.app`.
 * Production traffic goes through Cloudflare Workers (`*.workers.dev`),
 * which resolves on mobile data in India. Railway remains a fallback.
 */
export const APP_VERSION = '0.1.27';

/** Cloudflare Workers reverse-proxy → Railway (Play / mobile data). */
export const EDGE_API_ORIGIN = 'https://wonderrank-api.bramble-cathedral.workers.dev';
export const RAILWAY_API_ORIGIN = 'https://wonderrank-api-production.up.railway.app';

export const PROD_API_URL = `${EDGE_API_ORIGIN}/v1`;
export const PROD_ADVENTURE_URL = `${EDGE_API_ORIGIN}/adventure/bellwater/`;

export const API_CANDIDATES = [
  { id: 'edge', apiUrl: `${EDGE_API_ORIGIN}/v1`, adventureUrl: `${EDGE_API_ORIGIN}/adventure/bellwater/` },
  { id: 'railway', apiUrl: `${RAILWAY_API_ORIGIN}/v1`, adventureUrl: `${RAILWAY_API_ORIGIN}/adventure/bellwater/` },
] as const;

export type ApiCandidateId = (typeof API_CANDIDATES)[number]['id'];

const allowLocal = process.env.EXPO_PUBLIC_ALLOW_LOCAL === 'true';

function pickApiUrl(): string {
  if (!allowLocal) return PROD_API_URL;
  const local = process.env.EXPO_PUBLIC_API_URL;
  if (local && local.length > 0) return local;
  return 'http://127.0.0.1:3000/v1';
}

function pickAdventureUrl(): string {
  if (!allowLocal) return PROD_ADVENTURE_URL;
  const local = process.env.EXPO_PUBLIC_ADVENTURE_URL;
  if (local && local.length > 0) {
    return local.endsWith('/') ? local : `${local}/`;
  }
  return 'http://127.0.0.1:5177/';
}

export const config = {
  apiUrl: pickApiUrl(),
  adventureUrl: pickAdventureUrl(),
  homeStaleTimeMs: 60_000,
  authTokenKey: 'wonderrank.auth.token',
  authUserKey: 'wonderrank.auth.user',
  lastNameKey: 'wonderrank.auth.lastName',
  guestDeviceKey: 'wonderrank.auth.guestDevice',
  lastEmailKey: 'wonderrank.auth.lastEmail',
  apiEndpointKey: 'wonderrank.api.endpoint',
} as const;
