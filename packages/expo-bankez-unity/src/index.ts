import type { ComponentType } from 'react';
import { useEffect } from 'react';
import type { RnToUnityMessage, UnityToRnMessage } from '@bankez/game-bridge';
import { decodeBridgeMessage, encodeBridgeMessage } from '@bankez/game-bridge';
import {
  DeviceEventEmitter,
  NativeModules,
  Platform,
  requireNativeComponent,
  type ViewProps,
} from 'react-native';

type BankezUnityModule = {
  isAvailableSync?: () => boolean;
  postMessage?: (json: string) => void;
  lockOrientation?: (mode: string) => void;
};

const NativeUnity: BankezUnityModule | undefined = NativeModules.BankezUnity;

/** True when Unity android library is linked into the dev client build. */
export function isUnityNativeAvailable(): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    return NativeUnity?.isAvailableSync?.() === true;
  } catch {
    return false;
  }
}

export function lockScreenOrientation(mode: 'portrait' | 'landscape'): void {
  if (Platform.OS !== 'android') return;
  try {
    NativeUnity?.lockOrientation?.(mode);
  } catch {
    // Orientation lock is best-effort on stub / web.
  }
}

export function postMessageToUnity(message: RnToUnityMessage): void {
  if (!isUnityNativeAvailable() || !NativeUnity?.postMessage) {
    if (__DEV__) {
      console.info('[expo-bankez-unity] stub postMessage', message.type);
    }
    return;
  }
  NativeUnity.postMessage(encodeBridgeMessage(message));
}

export type UnityViewProps = ViewProps & {
  onUnityMessage?: (message: UnityToRnMessage) => void;
};

const UNITY_VIEW_NAME = 'BankezUnityView';

declare global {
  // eslint-disable-next-line no-var
  var __bankezUnityView: ComponentType<UnityViewProps> | undefined;
}

/** Native Unity view — cached so Fast Refresh does not double-register. */
function resolveUnityView(): ComponentType<UnityViewProps> | null {
  if (Platform.OS !== 'android') return null;
  if (!NativeUnity) return null;
  if (!global.__bankezUnityView) {
    global.__bankezUnityView = requireNativeComponent<UnityViewProps>(UNITY_VIEW_NAME);
  }
  return global.__bankezUnityView;
}

export const BankezUnityView: ComponentType<UnityViewProps> | null = resolveUnityView();

/** Subscribe to Unity → RN bridge messages. */
export function useUnityMessages(handler: (message: UnityToRnMessage) => void): void {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = DeviceEventEmitter.addListener('BankezUnityMessage', (json: string) => {
      try {
        const msg = decodeBridgeMessage(json);
        if (msg) handler(msg as UnityToRnMessage);
      } catch (e) {
        if (__DEV__) console.warn('[expo-bankez-unity] bad message', e);
      }
    });
    return () => sub.remove();
  }, [handler]);
}

export type { RnToUnityMessage, UnityToRnMessage };
