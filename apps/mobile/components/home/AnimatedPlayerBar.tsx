import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, Animated, StyleSheet, Text, View } from 'react-native';
import { colors, gradients } from '@/constants/colors';
import { useCountUp } from '@/hooks/useCountUp';
import type { PlayerSummary } from '@/types';

type Props = {
  displayName: string;
  player: PlayerSummary;
  animateFrom?: PlayerSummary | null;
};

export function AnimatedPlayerBar({ displayName, player, animateFrom }: Props) {
  const shouldAnimate = Boolean(animateFrom);
  const coinFrom = animateFrom?.coins ?? player.coins;
  const levelFrom = animateFrom?.level ?? player.level;
  const xpFrom = animateFrom?.xp ?? player.xp;

  const displayCoins = useCountUp(player.coins, {
    from: coinFrom,
    enabled: shouldAnimate,
  });
  const displayLevel = useCountUp(player.level, {
    from: levelFrom,
    duration: 600,
    enabled: shouldAnimate,
  });
  const displayXp = useCountUp(player.xp, {
    from: xpFrom,
    enabled: shouldAnimate,
  });

  const [levelFlash] = useState(() => new Animated.Value(0));
  const levelUp = shouldAnimate && (animateFrom?.level ?? player.level) < player.level;

  useEffect(() => {
    if (!levelUp) return;
    Animated.sequence([
      Animated.timing(levelFlash, { toValue: 1, duration: 300, useNativeDriver: false }),
      Animated.timing(levelFlash, { toValue: 0, duration: 700, useNativeDriver: false }),
    ]).start();
  }, [levelUp, levelFlash]);

  const xpPercent = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));
  const xpFromPercent = animateFrom
    ? Math.min(100, Math.round((animateFrom.xp / animateFrom.xpToNext) * 100))
    : xpPercent;

  const [barWidth] = useState(() => new Animated.Value(xpFromPercent));
  useEffect(() => {
    Animated.timing(barWidth, {
      toValue: xpPercent,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [xpPercent, barWidth]);

  const flashBg = levelFlash.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', 'rgba(124,58,237,0.35)'],
  });

  return (
    <Animated.View style={[styles.container, levelUp && { backgroundColor: flashBg, borderRadius: 12 }]}>
      <View style={styles.row}>
        <Pressable style={styles.avatar} onPress={() => router.push('/profile')}>
          <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
        </Pressable>
        <View style={styles.meta}>
          <Text style={styles.name}>{displayName}</Text>
          <View style={styles.levelRow}>
            <Text style={[styles.level, levelUp && styles.levelUp]}>Lv.{displayLevel}</Text>
            {levelUp ? <Text style={styles.levelUpBadge}>LEVEL UP!</Text> : null}
          </View>
        </View>
        <View style={styles.currencies}>
          <Text style={[styles.coin, shouldAnimate && coinFrom !== player.coins && styles.coinPulse]}>
            🪙 {displayCoins}
          </Text>
          <Text style={styles.streak}>🔥 {player.streak}</Text>
        </View>
      </View>
      <View style={styles.xpTrack}>
        <Animated.View
          style={[
            styles.xpFill,
            {
              width: barWidth.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={styles.xpLabel}>
        {displayXp} / {player.xpToNext} XP
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  avatarText: { color: colors.textPrimary, fontWeight: '800', fontSize: 18 },
  meta: { flex: 1 },
  name: { color: colors.textPrimary, fontWeight: '700', fontSize: 16 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  level: { color: colors.neonCyan, fontWeight: '600', fontSize: 13 },
  levelUp: { color: colors.worldPurple, fontWeight: '900', fontSize: 15 },
  levelUpBadge: {
    color: colors.worldPurple,
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 1,
  },
  currencies: { alignItems: 'flex-end', gap: 4 },
  coin: { color: colors.rewardGold, fontWeight: '700', fontSize: 14 },
  coinPulse: { fontSize: 16, fontWeight: '900' },
  streak: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },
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
  xpLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
});
