import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BuildCatalogSheet, InteriorGrid } from '@/components/world/MyWorldView';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
import type { BuildingCatalogItem, InteriorPlacement, InteriorRoomData } from '@/types';

type Props = {
  room: InteriorRoomData;
  buildMode: boolean;
  selectedItem: BuildingCatalogItem | null;
  catalogOpen: boolean;
  onBack: () => void;
  onDecorate: () => void;
  onCellPress: (x: number, y: number) => void;
  onPlacementLongPress: (p: InteriorPlacement) => void;
  onCatalogSelect: (item: BuildingCatalogItem) => void;
  onCatalogClose: () => void;
  expoGoHint?: boolean;
};

/** Kenney isometric grid — reliable on Expo Go (no R3F / GL). */
export function InteriorRoom2D({
  room,
  buildMode,
  selectedItem,
  catalogOpen,
  onBack,
  onDecorate,
  onCellPress,
  onPlacementLongPress,
  onCatalogSelect,
  onCatalogClose,
  expoGoHint,
}: Props) {
  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={onBack}>
          <Text style={styles.back}>← BACK TO WORLD</Text>
        </Pressable>

        {expoGoHint ? (
          <Text style={styles.expoHint}>
            Decorate mode with Kenney furniture art. Full 3D room on web / Dev Client build.
          </Text>
        ) : null}

        <View style={styles.header}>
          <Text style={styles.emoji}>{room.buildingEmoji}</Text>
          <View>
            <Text style={styles.title}>INSIDE · {room.buildingName.toUpperCase()}</Text>
            <Text style={styles.sub}>Furniture · paintings · pets · NPCs</Text>
          </View>
        </View>

        <View style={styles.toolbar}>
          <Text style={styles.coins}>🪙 {room.coins ?? 0}</Text>
          <Button
            title={buildMode ? 'DECORATING…' : 'DECORATE +'}
            variant={buildMode ? 'primary' : 'secondary'}
            onPress={onDecorate}
          />
        </View>

        {buildMode && selectedItem ? (
          <Text style={styles.hint}>
            Tap inside to place {selectedItem.emoji} {selectedItem.name}
          </Text>
        ) : null}

        <InteriorGrid
          gridWidth={room.gridWidth}
          gridHeight={room.gridHeight}
          placements={room.placements}
          buildMode={buildMode}
          selectedItem={selectedItem}
          onCellPress={onCellPress}
          onPlacementLongPress={onPlacementLongPress}
        />
      </ScrollView>

      {room.catalog ? (
        <BuildCatalogSheet
          visible={catalogOpen}
          catalog={room.catalog}
          mode="interior"
          coins={room.coins ?? 0}
          selectedId={selectedItem?.id ?? null}
          onSelect={onCatalogSelect}
          onClose={onCatalogClose}
        />
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 16, paddingBottom: 40 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  expoHint: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    backgroundColor: 'rgba(0,0,0,0.25)',
    padding: 10,
    borderRadius: 8,
  },
  header: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  emoji: { fontSize: 48 },
  title: { color: colors.textPrimary, fontWeight: '900', fontSize: 18, letterSpacing: 1 },
  sub: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 18 },
  hint: { color: colors.neonCyan, fontWeight: '600', textAlign: 'center', fontSize: 13 },
});
