import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { InteriorRoom2D } from '@/components/interior3d/InteriorRoom2D';
import { InteriorRoomGame } from '@/components/interior3d/InteriorRoomGame';
import { BuildCatalogSheet } from '@/components/world/MyWorldView';
import { World3DErrorBoundary } from '@/components/world3d/World3DErrorBoundary';
import { colors } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { isExpoGoClient, isInterior3DEnabled } from '@/lib/worldRenderer';
import {
  fetchInteriorRoom,
  placeInteriorItem,
  removeInteriorItem,
} from '@/services/myWorldService';
import { useAuthStore } from '@/stores/authStore';
import type { BuildingCatalogItem, InteriorPlacement, InteriorRoomData } from '@/types';

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function WorldRoomScreen() {
  useLockedOrientation('landscape');
  const { layoutId } = useLocalSearchParams<{ layoutId: string }>();
  const token = useAuthStore((s) => s.token);
  const use3D = isInterior3DEnabled();
  const [room, setRoom] = useState<InteriorRoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buildMode, setBuildMode] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<BuildingCatalogItem | null>(null);
  const [placing, setPlacing] = useState(false);

  const load = useCallback(async () => {
    if (!token || !layoutId) return;
    setLoading(true);
    setError(null);
    try {
      setRoom(await fetchInteriorRoom(token, layoutId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enter building');
    } finally {
      setLoading(false);
    }
  }, [token, layoutId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCellPress(x: number, y: number) {
    if (!token || !room || !selectedItem || !layoutId || placing) return;
    if (room.coins != null && room.coins < selectedItem.coinPrice) {
      Alert.alert('Not enough coins', 'Earn more by playing — then decorate your home!');
      return;
    }

    setPlacing(true);
    try {
      const result = await placeInteriorItem(
        token,
        layoutId,
        { itemId: selectedItem.id, gridX: x, gridY: y },
        randomUuid(),
      );
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              coins: result.coinsRemaining,
              placements: [...prev.placements, result.placement],
            }
          : prev,
      );
    } catch (err) {
      Alert.alert('Could not place', err instanceof Error ? err.message : 'Try another spot');
    } finally {
      setPlacing(false);
    }
  }

  function handlePlacementPress(placement: InteriorPlacement) {
    if (!token) return;
    Alert.alert('Remove item?', placement.item.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removeInteriorItem(token, placement.id).then(() => void load());
        },
      },
    ]);
  }

  function openDecorate() {
    setBuildMode(true);
    setCatalogOpen(true);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.neonCyan} size="large" />
      </View>
    );
  }

  if (error || !room) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? 'Room not found'}</Text>
      </View>
    );
  }

  const shared2D = {
    room,
    buildMode,
    selectedItem,
    catalogOpen,
    onBack: () => router.back(),
    onDecorate: openDecorate,
    onCellPress: (x: number, y: number) => void handleCellPress(x, y),
    onPlacementLongPress: handlePlacementPress,
    onCatalogSelect: (item: BuildingCatalogItem) => {
      setSelectedItem(item);
      setBuildMode(true);
    },
    onCatalogClose: () => setCatalogOpen(false),
    expoGoHint: isExpoGoClient(),
  };

  if (!use3D) {
    return <InteriorRoom2D {...shared2D} />;
  }

  return (
    <View style={styles.root}>
      <World3DErrorBoundary
        fallback={
          <InteriorRoom2D {...shared2D} expoGoHint={false} />
        }
      >
        <InteriorRoomGame
          gridWidth={room.gridWidth}
          gridHeight={room.gridHeight}
          buildingName={room.buildingName}
          buildingEmoji={room.buildingEmoji}
          coins={room.coins}
          placements={room.placements}
          buildMode={buildMode}
          selectedItem={selectedItem}
          onBack={() => router.back()}
          onDecorate={openDecorate}
          onCellPress={(x, y) => void handleCellPress(x, y)}
          onPlacementPress={handlePlacementPress}
        />
      </World3DErrorBoundary>

      {room.catalog ? (
        <BuildCatalogSheet
          visible={catalogOpen}
          catalog={room.catalog}
          mode="interior"
          coins={room.coins ?? 0}
          selectedId={selectedItem?.id ?? null}
          onSelect={(item) => {
            setSelectedItem(item);
            setBuildMode(true);
          }}
          onClose={() => setCatalogOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1520' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1520' },
  error: { color: colors.errorSoft, textAlign: 'center', padding: 24 },
});
