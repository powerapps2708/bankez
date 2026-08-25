import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
import type { PlayerSummary } from '@/types';

type Props = {
  displayName: string;
  player: PlayerSummary;
};

export function PlayerBar({ displayName, player }: Props) {
  const xpPercent = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.level}>Lv.{player.level}</Text>
        </View>
        <View style={styles.currencies}>
          <Text style={styles.coin}>🪙 {player.coins}</Text>
          <Text style={styles.streak}>🔥 {player.streak}</Text>
        </View>
      </View>
      <View style={styles.xpTrack}>
        <View style={[styles.xpFill, { width: `${xpPercent}%` }]} />
      </View>
      <Text style={styles.xpLabel}>
        {player.xp} / {player.xpToNext} XP
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandBlueDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.neonCyan,
  },
  avatarText: {
    color: colors.textPrimary,
    fontWeight: '800',
    fontSize: 18,
  },
  meta: {
    flex: 1,
  },
  name: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
  level: {
    color: colors.neonCyan,
    fontWeight: '600',
    fontSize: 13,
  },
  currencies: {
    alignItems: 'flex-end',
    gap: 4,
  },
  coin: {
    color: colors.rewardGold,
    fontWeight: '700',
    fontSize: 14,
  },
  streak: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  xpTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.cardBorder,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: colors.brandBlue,
    borderRadius: 999,
  },
  xpLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
