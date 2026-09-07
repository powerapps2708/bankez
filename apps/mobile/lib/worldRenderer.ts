import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { FEATURES } from '@/constants/featureFlags';

export type WorldRenderer = 'r3f' | 'unity' | '2d';
export type InteriorRenderer = 'r3f' | '2d';

/** Expo Go lacks reliable R3F native GL — use 2D grid unless forced. */
export function isExpoGoClient(): boolean {
  return Constants.appOwnership === 'expo';
}

/** Expo Go: use polished 2D walk mode — R3F 3D is dev-only until Unity ships. */
export function resolveWorldRenderer(): WorldRenderer {
  if (process.env.EXPO_PUBLIC_FORCE_2D === 'true') {
    return '2d';
  }

  if (
    isExpoGoClient() &&
    process.env.EXPO_PUBLIC_FORCE_3D !== 'true'
  ) {
    return '2d';
  }

  const pref = FEATURES.worldRenderer;
  if (pref === 'r3f') return 'r3f';

  const envFlag = process.env.EXPO_PUBLIC_UNITY_WORLD === 'true';
  const extraFlag = Constants.expoConfig?.extra?.unityWorld === true;
  const wantsUnity = FEATURES.unityWorld || envFlag || extraFlag || pref === 'unity';

  if (wantsUnity) {
    return 'unity';
  }
  return 'r3f';
}

export function isUnityWorldEnabled(): boolean {
  return resolveWorldRenderer() === 'unity';
}

/**
 * Interior room renderer — same Expo Go rule as outdoor world.
 * R3F + OrbitControls + texture billboards are unreliable in Expo Go; use 2D Kenney grid.
 * Web always gets 3D dollhouse view.
 */
export function resolveInteriorRenderer(): InteriorRenderer {
  if (process.env.EXPO_PUBLIC_FORCE_2D === 'true') {
    return '2d';
  }

  if (Platform.OS === 'web') {
    return 'r3f';
  }

  if (isExpoGoClient() && process.env.EXPO_PUBLIC_FORCE_3D !== 'true') {
    return '2d';
  }

  if (process.env.EXPO_PUBLIC_FORCE_3D === 'true') {
    return 'r3f';
  }

  // Native Dev Client: conservative default — interior 3D is heavier than outdoor R3F
  return '2d';
}

export function isInterior3DEnabled(): boolean {
  return resolveInteriorRenderer() === 'r3f';
}
