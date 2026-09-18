import { View } from 'react-native';
import type { MyWorldGameProps } from '@/components/world3d/MyWorldGame.types';
import { WorldExplorer } from '@/components/world/WorldExplorer';
import { World3DFallbackBanner } from '@/components/world3d/World3DErrorBoundary';
import { resolveWorldRenderer } from '@/lib/worldRenderer';

/**
 * Legacy My World host. Unity has been archived — this now only serves the
 * paused 2D / R3F placeholders. The real adventure lives in apps/godot-islands.
 */
export function WorldGameHost(props: MyWorldGameProps) {
  const renderer = resolveWorldRenderer();

  if (renderer === 'r3f') {
    const { MyWorldGame } = require('@/components/world3d/MyWorldGame.web') as typeof import('@/components/world3d/MyWorldGame.web');
    return <MyWorldGame {...props} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <World3DFallbackBanner message="Walk mode — adventure now lives in the Godot islands build." />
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

export { resolveWorldRenderer, isUnityWorldEnabled, isExpoGoClient, resolveInteriorRenderer, isInterior3DEnabled } from '@/lib/worldRenderer';
