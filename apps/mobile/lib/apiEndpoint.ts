import { API_CANDIDATES, type ApiCandidateId, config } from '@/constants/config';
import { getItem, setItem } from '@/utils/storage';

type Endpoint = (typeof API_CANDIDATES)[number];

let active: Endpoint = API_CANDIDATES[0];
let probing: Promise<Endpoint> | null = null;
/** True only after a successful /health probe this session. */
let lastProbeHealthy = false;

export function isApiEndpointHealthy(): boolean {
  return lastProbeHealthy;
}

function byId(id: string | null | undefined): Endpoint | null {
  if (!id) return null;
  return API_CANDIDATES.find((c) => c.id === id) ?? null;
}

async function probe(endpoint: Endpoint, timeoutMs: number): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${endpoint.apiUrl}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return false;
    // Railway returns JSON 404 "Application not found" when the service is gone —
    // treat that as unhealthy even if a proxy wraps it oddly.
    const text = await res.text();
    if (/Application not found/i.test(text)) return false;
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Race Cloudflare edge + Railway. Prefer the first healthy host.
 * Cached choice survives app restarts; failed requests re-probe.
 */
export async function ensureApiEndpoint(force = false): Promise<Endpoint> {
  if (!force && probing) return probing;

  probing = (async () => {
    if (!force) {
      const saved = byId(await getItem(config.apiEndpointKey));
      // Render free cold-start can take ~60s — allow a longer first probe.
      if (saved && (await probe(saved, 75_000))) {
        active = saved;
        lastProbeHealthy = true;
        return active;
      }
    }

    const results = await Promise.all(
      API_CANDIDATES.map(async (candidate) => ({
        candidate,
        // Prefer hosts that answer; skip slow dead ones via parallel race.
        ok: await probe(candidate, candidate.id === 'railway' ? 3_000 : 75_000),
      })),
    );

    const healthy = results.find((r) => r.ok)?.candidate;
    lastProbeHealthy = Boolean(healthy);
    const winner = healthy ?? API_CANDIDATES[0];
    active = winner;
    await setItem(config.apiEndpointKey, winner.id);
    return active;
  })();

  try {
    return await probing;
  } finally {
    probing = null;
  }
}

export function getActiveApiEndpoint(): Endpoint {
  return active;
}

export function getActiveApiLabel(): ApiCandidateId {
  return active.id;
}

export async function markApiEndpointFailed(): Promise<Endpoint> {
  return ensureApiEndpoint(true);
}
