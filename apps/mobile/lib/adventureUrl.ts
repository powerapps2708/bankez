import { getActiveApiEndpoint, ensureApiEndpoint } from '@/lib/apiEndpoint';

/** PlayCanvas Bellwater — follows the same edge/railway host as the API. */
export function bellwaterAdventureUrl(): string {
  return getActiveApiEndpoint().adventureUrl;
}

export function bellwaterAdventureStatusUrl(): string {
  return `${bellwaterAdventureUrl().replace(/\/?$/, '/')}status.json`;
}

export function adventurePlayUrl(opts?: { session?: string; embedded?: boolean }): string {
  void ensureApiEndpoint();
  const base = bellwaterAdventureUrl();
  const params = new URLSearchParams();
  params.set('island', 'bellwater');
  if (opts?.embedded !== false) params.set('embedded', '1');
  if (opts?.session) params.set('session', opts.session);
  params.set('v', 'wr1');
  const join = base.includes('?') ? '&' : '?';
  return `${base}${join}${params.toString()}`;
}
