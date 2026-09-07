import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { lockScreenOrientation } from 'expo-bankez-unity';

type Mode = 'portrait' | 'landscape';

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
