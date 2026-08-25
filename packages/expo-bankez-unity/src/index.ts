import type { ComponentType } from 'react';
import { useEffect } from 'react';
import type { RnToUnityMessage, UnityToRnMessage } from '@bankez/game-bridge';
import { decodeBridgeMessage, encodeBridgeMessage } from '@bankez/game-bridge';
import {
  NativeEventEmitter,
  NativeModules,
  Platform,
  requireNativeComponent,
  type ViewProps,
} from 'react-native';

type BankezUnityModule = {
  isAvailableSync?: () => boolean;
  postMessage?: (json: string) => void;
};

const NativeUnity: BankezUnityModule | undefined = NativeModules.BankezUnity;
const unityEmitter =
  Platform.OS === 'android' && NativeUnity
    ? new NativeEventEmitter(NativeModules.BankezUnity)
    : null;

/** True when Unity android library is linked into the dev client build. */
export function isUnityNativeAvailable(): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    return NativeUnity?.isAvailableSync?.() === true;
  } catch {
    return false;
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

/** Native Unity view — only renders when library is linked; otherwise null. */
export const BankezUnityView: ComponentType<UnityViewProps> | null =
  isUnityNativeAvailable()
    ? requireNativeComponent<UnityViewProps>('BankezUnityView')
    : null;

/** Subscribe to Unity → RN bridge messages. */
export function useUnityMessages(handler: (message: UnityToRnMessage) => void): void {
  useEffect(() => {
    if (!unityEmitter) return;
    const sub = unityEmitter.addListener('BankezUnityMessage', (json: string) => {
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
