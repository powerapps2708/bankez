import { getActiveApiEndpoint } from '@/lib/apiEndpoint';

/** Godot web build, served by the API at /islands/rainy/ */
export function rainyIslandUrl(): string {
  if (process.env.EXPO_PUBLIC_ISLAND_URL) {
    return process.env.EXPO_PUBLIC_ISLAND_URL;
  }
  const api = getActiveApiEndpoint().apiUrl.replace(/\/$/, '');
  const origin = api.replace(/\/v1$/, '');
  return `${origin}/islands/rainy/`;
}

export function islandUrl(islandId = 'rainy_village'): string {
  const base = rainyIslandUrl();
  const join = base.includes('?') ? '&' : '?';
  return `${base}${join}island=${encodeURIComponent(islandId)}`;
}

export function rainyIslandStatusUrl(): string {
  return `${rainyIslandUrl().replace(/\/?$/, '/')}status.json`;
}
