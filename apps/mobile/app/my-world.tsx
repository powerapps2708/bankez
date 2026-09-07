import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { BuildCatalogSheet, ShowcaseSheet } from '@/components/world/MyWorldView';
import { WorldExplorer } from '@/components/world/WorldExplorer';
import { WorldGameHost } from '@/components/unity/WorldGameHost';
import { World3DErrorBoundary, World3DFallbackBanner } from '@/components/world3d/World3DErrorBoundary';
import { colors } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { ApiError } from '@/services/apiClient';
import { fetchMyWorld, movePlacement, placeBuilding, removePlacement, visitWorld } from '@/services/myWorldService';
import { placementAllowedInZone } from '@/utils/worldZones';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';
import type { BuildingCatalogItem, MyWorldData, WorldPlacement } from '@/types';

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function MyWorldScreen() {
  useLockedOrientation('landscape');
  const { visitUserId } = useLocalSearchParams<{ visitUserId?: string }>();
  const token = useAuthStore((s) => s.token);
  const [world, setWorld] = useState<MyWorldData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buildMode, setBuildMode] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingCatalogItem | null>(null);
  const [placing, setPlacing] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [movingPlacementId, setMovingPlacementId] = useState<string | null>(null);
  const [coinAnimateFrom, setCoinAnimateFrom] = useState<number | null>(null);
  const [placementZone, setPlacementZone] = useState<'land' | 'arena'>('land');
  const consumeSnapshot = useRewardStore((s) => s.consumeSnapshot);

  const load = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data =
        visitUserId && visitUserId.length > 0
          ? await visitWorld(token, visitUserId)
          : await fetchMyWorld(token);
      setWorld(data);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Failed to load world');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token, visitUserId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (coinAnimateFrom == null) return;
    const id = setTimeout(() => setCoinAnimateFrom(null), 2200);
    return () => clearTimeout(id);
  }, [coinAnimateFrom]);

  useFocusEffect(
    useCallback(() => {
      const snap = consumeSnapshot();
      if (snap) setCoinAnimateFrom(snap.coins);
      void load(true);
    }, [load, consumeSnapshot]),
  );

  async function handlePlaceAt(x: number, y: number, rotation = 0) {
    if (!token || !world || !selectedBuilding || placing || !buildMode) return;

    if (movingPlacementId) {
      setPlacing(true);
      try {
        const result = await movePlacement(token, movingPlacementId, {
          gridX: x,
          gridY: y,
          rotation,
        });
        setWorld((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            landPlacements: prev.landPlacements.map((p) =>
              p.id === movingPlacementId ? result.placement : p,
            ),
          };
        });
        setMovingPlacementId(null);
        setSelectedBuilding(null);
        setBuildMode(false);
        setCatalogOpen(false);
      } catch (err) {
        Alert.alert('Could not move', err instanceof Error ? err.message : 'Try another spot');
      } finally {
        setPlacing(false);
      }
      return;
    }

    if (selectedBuilding.isProtected) {
      Alert.alert('Protected item', 'Your starter tent is already in your world — decorate around it!');
      return;
    }

    if (
      selectedBuilding.coinPrice > 0 &&
      world.coins != null &&
      world.coins < selectedBuilding.coinPrice
    ) {
      const shortfall = selectedBuilding.coinPrice - world.coins;
      Alert.alert(
        'Not enough coins',
        `You need ${selectedBuilding.coinPrice} 🪙 but have ${world.coins}. Earn ${shortfall} more from practice!`,
        [{ text: 'Practice', onPress: () => router.push({ pathname: '/session', params: { type: 'practice' } }) }, { text: 'OK' }],
      );
      return;
    }

    if (
      !placementAllowedInZone(
        x,
        y,
        selectedBuilding.zone === 'arena' ? 'arena' : placementZone,
        world.land.gridWidth,
        world.land.gridHeight,
      )
    ) {
      Alert.alert(
        'Wrong zone',
        selectedBuilding.zone === 'arena' || placementZone === 'arena'
          ? 'Arena items go in the orange corner (bottom-right of the map).'
          : 'Land items cannot be placed in the arena corner.',
      );
      return;
    }

    const apiZone = selectedBuilding.zone === 'arena' || placementZone === 'arena' ? 'arena' : 'land';

    setPlacing(true);
    try {
      const result = await placeBuilding(
        token,
        { buildingId: selectedBuilding.id, zone: apiZone, gridX: x, gridY: y, rotation },
        randomUuid(),
      );
      setWorld((prev) => {
        if (!prev) return prev;
        const key = apiZone === 'arena' ? 'arenaPlacements' : 'landPlacements';
        return {
          ...prev,
          coins: result.coinsRemaining,
          [key]: [...prev[key], result.placement],
          stats: {
            ...prev.stats,
            landCount: apiZone === 'land' ? prev.stats.landCount + 1 : prev.stats.landCount,
            arenaCount: apiZone === 'arena' ? prev.stats.arenaCount + 1 : prev.stats.arenaCount,
            buildingCount: prev.stats.buildingCount + 1,
          },
        };
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_COINS') {
        Alert.alert(
          'Not enough coins',
          `You need more coins to buy ${selectedBuilding.name}. Keep practicing!`,
          [{ text: 'Practice', onPress: () => router.push({ pathname: '/session', params: { type: 'practice' } }) }, { text: 'OK' }],
        );
      } else if (err instanceof ApiError && err.code === 'STARTER_EXISTS') {
        Alert.alert('Starter tent', err.message);
      } else {
        Alert.alert('Could not place', err instanceof Error ? err.message : 'Try another spot');
      }
    } finally {
      setPlacing(false);
    }
  }

  function handlePlacementPress(placement: WorldPlacement) {
    if (placement.building.hasInterior) {
      router.push({ pathname: '/world-room/[layoutId]', params: { layoutId: placement.id } });
    }
  }

  function handlePlacementLongPress(placement: WorldPlacement) {
    if (!token || !world?.isOwner || !buildMode) return;
    if (placement.building.slug === 'starter-tent') {
      Alert.alert('Protected', 'Your starter tent stays — decorate around it!');
      return;
    }
    Alert.alert(placement.building.name, 'What would you like to do?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Move',
        onPress: () => {
          const catalogItem = world.catalog?.find((c) => c.id === placement.buildingId);
          if (catalogItem) {
            setMovingPlacementId(placement.id);
            setSelectedBuilding(catalogItem);
            setBuildMode(true);
            setCatalogOpen(false);
          }
        },
      },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removePlacement(token, placement.id).then(() => void load());
        },
      },
    ]);
  }

  function handleCopyVisitCode() {
    if (!world) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(world.owner.id).then(() => {
        Alert.alert('Copied!', 'Visit code copied for friends.');
      });
      return;
    }
    Alert.alert('Visit code', world.owner.id);
  }

  function toggleBuildMode() {
    if (buildMode) {
      setBuildMode(false);
      setCatalogOpen(false);
      setSelectedBuilding(null);
      setMovingPlacementId(null);
    } else {
      setBuildMode(true);
      setCatalogOpen(true);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.neonCyan} size="large" />
      </View>
    );
  }

  if (error || !world) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? 'World not found'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <World3DErrorBoundary
        fallback={
          <View style={styles.root}>
            <World3DFallbackBanner message="3D world failed to load — tap Exit and try again." />
            <WorldExplorer
              world={world}
              buildMode={buildMode}
              selectedBuilding={selectedBuilding}
              onCellPress={(x, y) => void handlePlaceAt(x, y)}
              onPlacementPress={handlePlacementPress}
              onPlacementLongPress={handlePlacementLongPress}
              onOpenBuild={toggleBuildMode}
              onExit={() => router.back()}
            />
          </View>
        }
      >
        <WorldGameHost
          world={world}
          buildMode={buildMode}
          selectedBuilding={selectedBuilding}
          movingPlacementId={movingPlacementId}
          onPlaceAt={(x, y, rotation) => void handlePlaceAt(x, y, rotation)}
          onPlacementPress={handlePlacementPress}
          onPlacementLongPress={handlePlacementLongPress}
          onOpenBuild={toggleBuildMode}
          onOpenPractice={() => router.push({ pathname: '/session', params: { type: 'practice' } })}
          onOpenShowcase={() => setShowcaseOpen(true)}
          onExit={() => router.back()}
          coinAnimateFrom={coinAnimateFrom}
        />
      </World3DErrorBoundary>

      {world.catalog ? (
        <BuildCatalogSheet
          visible={catalogOpen}
          catalog={world.catalog}
          coins={world.coins ?? 0}
          selectedId={selectedBuilding?.id ?? null}
          shopZone={placementZone}
          onShopZoneChange={(z) => {
            setPlacementZone(z);
            setSelectedBuilding(null);
          }}
          onSelect={(item) => {
            if (item.isProtected) {
              Alert.alert('Protected', 'Your starter tent stays — decorate around it!');
              return;
            }
            if (item.coinPrice > 0 && (world.coins ?? 0) < item.coinPrice) {
              Alert.alert(
                'Need more coins',
                `${item.name} costs ${item.coinPrice} 🪙. You have ${world.coins ?? 0}.`,
              );
              return;
            }
            if (item.zone === 'arena') setPlacementZone('arena');
            else if (item.zone === 'land') setPlacementZone('land');
            setSelectedBuilding(item);
            setBuildMode(true);
          }}
          onClose={() => {
            setCatalogOpen(false);
            if (!selectedBuilding) setBuildMode(false);
          }}
        />
      ) : null}

      <ShowcaseSheet
        visible={showcaseOpen}
        world={world}
        onClose={() => setShowcaseOpen(false)}
        onCopyLink={handleCopyVisitCode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1220' },
  error: { color: colors.errorSoft, textAlign: 'center', padding: 24 },
});
