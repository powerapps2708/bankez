import { Platform, View } from 'react-native';
import type { MyWorldGameProps } from '@/components/world3d/MyWorldGame.types';
import { WorldExplorer } from '@/components/world/WorldExplorer';
import { World3DFallbackBanner } from '@/components/world3d/World3DErrorBoundary';
import { UnityWorldGame } from '@/components/unity/UnityWorldGame';
import { resolveWorldRenderer } from '@/lib/worldRenderer';

/** Routes MY WORLD to Unity (preferred on device) or 2D grid. Never the R3F prototype on Android. */
export function WorldGameHost(props: MyWorldGameProps) {
  const renderer = resolveWorldRenderer();

  if (renderer === 'unity' || Platform.OS === 'android') {
    return <UnityWorldGame {...props} />;
  }

  if (renderer === '2d') {
    return (
      <View style={{ flex: 1 }}>
        <World3DFallbackBanner message="Walk mode — your character from Locker shows here." />
        <WorldExplorer
          world={props.world}
          buildMode={props.buildMode}
          selectedBuilding={props.selectedBuilding}
          onCellPress={(x, y) => props.onPlaceAt(x, y, 0)}
          onPlacementPress={(p) => props.onPlacementPress?.(p)}
          onPlacementLongPress={(p) => props.onPlacementLongPress?.(p)}
          onOpenBuild={props.onOpenBuild}
          onExit={props.onExit}
        />
      </View>
    );
  }

  const { MyWorldGame } = require('@/components/world3d/MyWorldGame.web') as typeof import('@/components/world3d/MyWorldGame.web');
  return <MyWorldGame {...props} />;
}

export { resolveWorldRenderer, isUnityWorldEnabled, isExpoGoClient, resolveInteriorRenderer, isInterior3DEnabled } from '@/lib/worldRenderer';
