import { Platform } from 'react-native';
import type { MyWorldGameProps } from '@/components/world3d/MyWorldGame.types';
import { MyWorldGame as MyWorldGameR3fWeb } from '@/components/world3d/MyWorldGame.web';
import { MyWorldGame as MyWorldGameR3fNative } from '@/components/world3d/MyWorldGame.native';
import { UnityWorldGame } from '@/components/unity/UnityWorldGame';
import { resolveWorldRenderer } from '@/lib/worldRenderer';

const MyWorldGameR3f = Platform.OS === 'web' ? MyWorldGameR3fWeb : MyWorldGameR3fNative;

/** Routes MY WORLD to Unity (when linked) or R3F prototype. */
export function WorldGameHost(props: MyWorldGameProps) {
  const renderer = resolveWorldRenderer();
  if (renderer === 'unity') {
    return <UnityWorldGame {...props} />;
  }
  return <MyWorldGameR3f {...props} />;
}

export { resolveWorldRenderer, isUnityWorldEnabled } from '@/lib/worldRenderer';
