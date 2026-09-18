import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { isExpoGo } from '@/lib/isExpoGo';

type Mode = 'portrait' | 'landscape';

type OrientationApi = {
  lockAsync: (lock: number) => Promise<void>;
  OrientationLock: { LANDSCAPE: number; PORTRAIT_UP: number };
};

function orientationApi(): OrientationApi | null {
  if (isExpoGo()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-screen-orientation') as OrientationApi;
  } catch {
    return null;
  }
}

export function lockScreenOrientation(mode: Mode): void {
  const api = orientationApi();
  if (!api) return;
  const lock = mode === 'landscape' ? api.OrientationLock.LANDSCAPE : api.OrientationLock.PORTRAIT_UP;
  void api.lockAsync(lock);
}

export function useLockedOrientation(mode: Mode) {
  useFocusEffect(
    useCallback(() => {
      lockScreenOrientation(mode);
      return () => {
        lockScreenOrientation('portrait');
      };
    }, [mode]),
  );
}
