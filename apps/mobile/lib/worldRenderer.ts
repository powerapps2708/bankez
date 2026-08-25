import Constants from 'expo-constants';
import { FEATURES } from '@/constants/featureFlags';
import { isUnityNativeAvailable } from 'expo-bankez-unity';

export type WorldRenderer = 'r3f' | 'unity';

/** Pick 3D renderer: Unity when enabled + native lib linked, else R3F prototype. */
export function resolveWorldRenderer(): WorldRenderer {
  const pref = FEATURES.worldRenderer;
  if (pref === 'r3f') return 'r3f';
  if (pref === 'unity') {
    return isUnityNativeAvailable() ? 'unity' : 'r3f';
  }

  const envFlag = process.env.EXPO_PUBLIC_UNITY_WORLD === 'true';
  const extraFlag = Constants.expoConfig?.extra?.unityWorld === true;
  const wantsUnity = FEATURES.unityWorld || envFlag || extraFlag;

  if (wantsUnity && isUnityNativeAvailable()) return 'unity';
  return 'r3f';
}

export function isUnityWorldEnabled(): boolean {
  return resolveWorldRenderer() === 'unity';
}
