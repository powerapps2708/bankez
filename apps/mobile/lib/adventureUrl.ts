import { config } from '@/constants/config';

/** PlayCanvas Bellwater build, served by the API at /adventure/bellwater/ */
export function bellwaterAdventureUrl(): string {
  if (process.env.EXPO_PUBLIC_ADVENTURE_URL) {
    return process.env.EXPO_PUBLIC_ADVENTURE_URL;
  }
  const api = config.apiUrl.replace(/\/$/, '');
  const origin = api.replace(/\/v1$/, '');
  return `${origin}/adventure/bellwater/`;
}

export function bellwaterAdventureStatusUrl(): string {
  return `${bellwaterAdventureUrl().replace(/\/?$/, '/')}status.json`;
}

export function adventurePlayUrl(opts?: { session?: string; embedded?: boolean }): string {
  const base = bellwaterAdventureUrl();
  const params = new URLSearchParams();
  params.set('island', 'bellwater');
  if (opts?.embedded !== false) params.set('embedded', '1');
  if (opts?.session) params.set('session', opts.session);
  params.set('v', 'bw42');
  const join = base.includes('?') ? '&' : '?';
  return `${base}${join}${params.toString()}`;
}
