import { Canvas } from '@/lib/r3f';
import { Suspense } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { InteriorRoomScene } from '@/components/interior3d/InteriorRoomScene';
import { interiorCameraPosition } from '@/components/interior3d/InteriorRoomShell';
import { colors } from '@/constants/colors';
import type { BuildingCatalogItem, InteriorPlacement } from '@/types';

export type InteriorRoomGameProps = {
  gridWidth: number;
  gridHeight: number;
  buildingName: string;
  buildingEmoji: string;
  coins?: number;
  placements: InteriorPlacement[];
  buildMode: boolean;
  selectedItem: BuildingCatalogItem | null;
  onBack: () => void;
  onDecorate: () => void;
  onCellPress: (x: number, y: number) => void;
  onPlacementPress?: (placement: InteriorPlacement) => void;
};

export function InteriorRoomGame({
  gridWidth,
  gridHeight,
  buildingName,
  buildingEmoji,
  coins,
  placements,
  buildMode,
  selectedItem,
  onBack,
  onDecorate,
  onCellPress,
  onPlacementPress,
}: InteriorRoomGameProps) {
  const cam = interiorCameraPosition(gridWidth, gridHeight);

  return (
    <View style={styles.root}>
      <Suspense
        fallback={
          <View style={styles.loader}>
            <ActivityIndicator color={colors.neonCyan} size="large" />
            <Text style={styles.loaderText}>Loading room…</Text>
          </View>
        }
      >
        <Canvas
          style={styles.canvas}
          camera={{ fov: 48, near: 0.1, far: 80, position: cam }}
          gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
          dpr={[1, 1.5]}
        >
          <InteriorRoomScene
            gridWidth={gridWidth}
            gridHeight={gridHeight}
            placements={placements}
            buildMode={buildMode}
            selectedItem={selectedItem}
            onCellPress={onCellPress}
            onPlacementPress={onPlacementPress}
          />
        </Canvas>
      </Suspense>

      <View style={styles.hud} pointerEvents="box-none">
        <View style={styles.topRow}>
          <Pressable onPress={onBack} style={styles.pill}>
            <Text style={styles.pillText}>← Exit</Text>
          </Pressable>
          <View style={styles.titleWrap}>
            <Text style={styles.emoji}>{buildingEmoji}</Text>
            <View>
              <Text style={styles.title}>INSIDE</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {buildingName}
              </Text>
            </View>
          </View>
          {coins != null ? <Text style={styles.coins}>🪙 {coins}</Text> : <View style={{ width: 48 }} />}
        </View>

        <View style={styles.bottomRow}>
          {buildMode && selectedItem ? (
            <Text style={styles.hint}>
              Tap floor to place {selectedItem.emoji} {selectedItem.name}
            </Text>
          ) : (
            <Text style={styles.hint}>Pinch/drag to look around · Tap item to remove</Text>
          )}
          <Pressable onPress={onDecorate} style={[styles.decorBtn, buildMode && styles.decorBtnActive]}>
            <Text style={styles.decorBtnText}>{buildMode ? 'SHOP…' : 'DECORATE +'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1520' },
  canvas: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderText: { color: colors.neonCyan, fontWeight: '600' },
  hud: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', padding: 16, paddingTop: 52 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  pillText: { color: colors.neonCyan, fontWeight: '800', fontSize: 13 },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' },
  emoji: { fontSize: 28 },
  title: { color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 1.2 },
  subtitle: { color: 'rgba(255,255,255,0.75)', fontWeight: '600', fontSize: 11, maxWidth: 140 },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 16 },
  bottomRow: { gap: 10, alignItems: 'stretch' },
  hint: {
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  decorBtn: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  decorBtnActive: {
    backgroundColor: colors.neonCyan,
    borderColor: colors.neonCyan,
  },
  decorBtnText: { color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },
});
