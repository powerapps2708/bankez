import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BuildCatalogSheet, InteriorGrid } from '@/components/world/MyWorldView';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
import {
  fetchInteriorRoom,
  placeInteriorItem,
  removeInteriorItem,
} from '@/services/myWorldService';
import { useAuthStore } from '@/stores/authStore';
import type { BuildingCatalogItem, InteriorRoomData } from '@/types';

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function WorldRoomScreen() {
  const { layoutId } = useLocalSearchParams<{ layoutId: string }>();
  const token = useAuthStore((s) => s.token);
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

  function handleLongPress(placementId: string, name: string) {
    if (!token) return;
    Alert.alert('Remove item?', name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removeInteriorItem(token, placementId).then(() => void load());
        },
      },
    ]);
  }

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← BACK TO WORLD</Text>
        </Pressable>

        {loading ? (
          <ActivityIndicator color={colors.neonCyan} style={{ marginTop: 40 }} />
        ) : error || !room ? (
          <Text style={styles.error}>{error ?? 'Room not found'}</Text>
        ) : (
          <>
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
                onPress={() => {
                  setBuildMode(true);
                  setCatalogOpen(true);
                }}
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
              onCellPress={(x, y) => void handleCellPress(x, y)}
              onPlacementLongPress={(p) => handleLongPress(p.id, p.item.name)}
            />
          </>
        )}
      </ScrollView>

      {room?.catalog ? (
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
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 16, paddingBottom: 40 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  error: { color: colors.errorSoft, textAlign: 'center', marginTop: 24 },
  header: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  emoji: { fontSize: 48 },
  title: { color: colors.textPrimary, fontWeight: '900', fontSize: 18, letterSpacing: 1 },
  sub: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 18 },
  hint: { color: colors.neonCyan, fontWeight: '600', textAlign: 'center', fontSize: 13 },
});
