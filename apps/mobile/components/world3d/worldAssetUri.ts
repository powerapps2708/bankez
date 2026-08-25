import { Asset } from 'expo-asset';
import type { ImageSourcePropType } from 'react-native';
import { Image, Platform } from 'react-native';
import { WORLD_BUILDINGS } from '@/constants/worldAssets';

type AssetLike = string | number | { uri?: string; default?: unknown };

function uriFromSource(source: AssetLike): string | null {
  if (typeof source === 'string') return source;
  if (typeof source === 'object' && source !== null) {
    if ('uri' in source && typeof source.uri === 'string') return source.uri;
    const nested = source.default;
    if (typeof nested === 'string') return nested;
    if (typeof nested === 'object' && nested !== null && 'uri' in nested) {
      const uri = (nested as { uri?: string }).uri;
      if (typeof uri === 'string') return uri;
    }
  }
  if (Platform.OS !== 'web' && typeof Image.resolveAssetSource === 'function') {
    return Image.resolveAssetSource(source as ImageSourcePropType)?.uri ?? null;
  }
  return null;
}

export function worldBuildingTextureUri(assetKey: string): string | null {
  const source = WORLD_BUILDINGS[assetKey] as AssetLike | undefined;
  if (!source) return null;
  return uriFromSource(source);
}

const uriCache = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();

export async function loadWorldBuildingTextureUri(assetKey: string): Promise<string | null> {
  const cached = uriCache.get(assetKey);
  if (cached) return cached;

  const inflight = pending.get(assetKey);
  if (inflight) return inflight;

  const task = (async () => {
    const source = WORLD_BUILDINGS[assetKey];
    if (!source) return null;

    const direct = uriFromSource(source as AssetLike);
    if (direct) {
      uriCache.set(assetKey, direct);
      return direct;
    }

    try {
      const asset = Asset.fromModule(source as number);
      await asset.downloadAsync();
      const uri = asset.localUri ?? asset.uri;
      if (uri) uriCache.set(assetKey, uri);
      return uri ?? null;
    } catch {
      return null;
    } finally {
      pending.delete(assetKey);
    }
  })();

  pending.set(assetKey, task);
  return task;
}
