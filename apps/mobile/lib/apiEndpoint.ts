import { API_CANDIDATES, type ApiCandidateId, config } from '@/constants/config';
import { getItem, setItem } from '@/utils/storage';

type Endpoint = (typeof API_CANDIDATES)[number];

let active: Endpoint = API_CANDIDATES[0];
let probing: Promise<Endpoint> | null = null;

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
    return res.ok;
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
      if (saved && (await probe(saved, 6_000))) {
        active = saved;
        return active;
      }
    }

    const results = await Promise.all(
      API_CANDIDATES.map(async (candidate) => ({
        candidate,
        ok: await probe(candidate, 8_000),
      })),
    );

    const winner = results.find((r) => r.ok)?.candidate ?? API_CANDIDATES[0];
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
