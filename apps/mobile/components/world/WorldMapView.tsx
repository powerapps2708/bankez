import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LevelDetailSheet } from '@/components/world/LevelDetailSheet';
import { colors, gradients } from '@/constants/colors';
import { fetchWorldMap } from '@/services/worldsService';
import { useAuthStore } from '@/stores/authStore';
import type { MapLevel, MapWorld } from '@/types';
import { useQuery } from '@tanstack/react-query';

function LevelNode({
  level,
  onPress,
}: {
  level: MapLevel;
  onPress: () => void;
}) {
  const icon = level.isBoss ? '👑' : level.isTreasure ? '💎' : level.status === 'completed' ? '✓' : level.status === 'locked' ? '🔒' : '●';
  const isCurrent = level.status === 'current';

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.node,
        level.isBoss && styles.nodeBoss,
        level.isTreasure && styles.nodeTreasure,
        level.status === 'completed' && styles.nodeDone,
        level.status === 'locked' && styles.nodeLocked,
        isCurrent && styles.nodeCurrent,
      ]}
    >
      <Text style={styles.nodeIcon}>{icon}</Text>
      <Text style={styles.nodeNum}>L{level.levelNumber}</Text>
    </Pressable>
  );
}

function WorldSection({
  world,
  onLevelPress,
}: {
  world: MapWorld;
  onLevelPress: (level: MapLevel, worldName: string) => void;
}) {
  return (
    <View style={[styles.worldBlock, !world.unlocked && styles.worldLockedBlock]}>
      <Text style={styles.worldTitle}>
        {world.unlocked ? '═══' : '🔒'} {world.name.toUpperCase()}
      </Text>
      {!world.unlocked ? (
        <Text style={styles.worldLockHint}>Unlock at Player Lv.{world.unlockPlayerLevel}</Text>
      ) : null}
      <View style={styles.pathRow}>
        {world.levels.map((level, i) => (
          <View key={level.id} style={styles.pathItem}>
            {i > 0 ? <Text style={styles.pathLine}>—</Text> : null}
            <LevelNode level={level} onPress={() => onLevelPress(level, world.name)} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function WorldMapView() {
  const token = useAuthStore((s) => s.token);
  const [selected, setSelected] = useState<{ level: MapLevel; worldName: string } | null>(null);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['worldMap', token],
    queryFn: () => fetchWorldMap(token!),
    enabled: Boolean(token),
  });

  const onPlay = useCallback(() => {
    if (!selected) return;
    setSelected(null);
    router.push({
      pathname: '/session',
      params: { type: 'game', levelId: selected.level.id },
    });
  }, [selected]);

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} tintColor={colors.neonCyan} onRefresh={() => void refetch()} />
        }
      >
        <Text style={styles.header}>WORLD MAP</Text>
        <Text style={styles.sub}>Your syllabus is the game world</Text>

        {isLoading ? (
          <ActivityIndicator color={colors.neonCyan} style={{ marginTop: 40 }} />
        ) : isError || !data ? (
          <Text style={styles.state}>Could not load world map. Pull to retry.</Text>
        ) : (
          <>
            <View style={styles.playerChip}>
              <Text style={styles.playerChipText}>Player Lv.{data.playerLevel}</Text>
            </View>
            {data.worlds.map((world) => (
              <WorldSection
                key={world.id}
                world={world}
                onLevelPress={(level, worldName) => setSelected({ level, worldName })}
              />
            ))}
          </>
        )}
      </ScrollView>

      <LevelDetailSheet
        level={selected?.level ?? null}
        worldName={selected?.worldName}
        visible={selected !== null}
        onClose={() => setSelected(null)}
        onPlay={onPlay}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 20, paddingBottom: 40 },
  header: { color: colors.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: 2 },
  sub: { color: colors.textSecondary, fontWeight: '600', marginTop: -8 },
  state: { color: colors.textSecondary, textAlign: 'center', marginTop: 32 },
  playerChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,58,237,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.worldPurple ?? '#7C3AED',
  },
  playerChipText: { color: colors.neonCyan, fontWeight: '800', fontSize: 12 },
  worldBlock: { gap: 10 },
  worldLockedBlock: { opacity: 0.55 },
  worldTitle: { color: colors.textPrimary, fontWeight: '900', letterSpacing: 1, fontSize: 14 },
  worldLockHint: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  pathRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  pathItem: { flexDirection: 'row', alignItems: 'center' },
  pathLine: { color: colors.textMuted, marginHorizontal: 2 },
  node: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCurrent: {
    borderColor: colors.rewardGold,
    shadowColor: colors.neonCyan,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 6,
  },
  nodeDone: { borderColor: colors.successGreen, opacity: 0.85 },
  nodeLocked: { borderColor: colors.textMuted, opacity: 0.5 },
  nodeBoss: { width: 60, height: 60, borderRadius: 30, borderColor: colors.errorSoft },
  nodeTreasure: { borderColor: colors.rewardGold },
  nodeIcon: { fontSize: 16 },
  nodeNum: { color: colors.textSecondary, fontSize: 9, fontWeight: '800' },
});
