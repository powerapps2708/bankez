import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Animated, StyleSheet, Text, View } from 'react-native';
import { LevelUpModal } from '@/components/rewards/LevelUpModal';
import { colors, radius } from '@/constants/colors';
import { useCountUp } from '@/hooks/useCountUp';
import type { PlayerSummary } from '@/types';

type Props = {
  displayName: string;
  player: PlayerSummary;
  animateFrom?: PlayerSummary | null;
};

/**
 * `coins`   — coin total counts up and the XP bar fills toward the level line.
 * `claim`   — level-up popup is waiting to be claimed.
 * `settled` — everything shows the real current values.
 *
 * Without this the bar would animate a level-up backwards: XP resets to near
 * zero in the new level, so a single animation reads as losing progress.
 */
type Stage = 'coins' | 'claim' | 'settled';

const COIN_COUNT_MS = 900;

export function AnimatedPlayerBar({ displayName, player, animateFrom }: Props) {
  const shouldAnimate = Boolean(animateFrom);
  const leveledUp = Boolean(animateFrom && animateFrom.level < player.level);

  const [stage, setStage] = useState<Stage>(() => (leveledUp ? 'coins' : 'settled'));

  // A fresh snapshot means a fresh sequence.
  useEffect(() => {
    setStage(leveledUp ? 'coins' : 'settled');
  }, [leveledUp, animateFrom]);

  // Hold the popup back until the coin count-up has finished.
  useEffect(() => {
    if (stage !== 'coins') return;
    const id = setTimeout(() => setStage('claim'), COIN_COUNT_MS + 250);
    return () => clearTimeout(id);
  }, [stage]);

  const coinFrom = animateFrom?.coins ?? player.coins;
  const displayCoins = useCountUp(player.coins, {
    from: coinFrom,
    duration: COIN_COUNT_MS,
    enabled: shouldAnimate,
  });

  // The level number only flips once the player has claimed it.
  const shownLevel = stage === 'settled' ? player.level : (animateFrom?.level ?? player.level);
  const preLevelUp = stage !== 'settled';

  const xpPercent = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));
  const xpFromPercent = animateFrom
    ? Math.min(100, Math.round((animateFrom.xp / animateFrom.xpToNext) * 100))
    : xpPercent;

  // Before the claim the bar runs to a full level rather than snapping back.
  const targetPercent = preLevelUp ? 100 : xpPercent;

  const barWidth = useRef(new Animated.Value(xpFromPercent)).current;
  useEffect(() => {
    if (stage === 'settled' && leveledUp) {
      // New level starts from an empty bar, then fills to where you actually are.
      barWidth.setValue(0);
    }
    Animated.timing(barWidth, {
      toValue: targetPercent,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [targetPercent, barWidth, stage, leveledUp]);

  const coinsGained = animateFrom ? Math.max(0, player.coins - animateFrom.coins) : 0;
  const xpGained = animateFrom
    ? Math.max(0, player.xp + (player.level - animateFrom.level) * animateFrom.xpToNext - animateFrom.xp)
    : 0;

  return (
    <>
      <Pressable style={styles.card} onPress={() => router.push('/profile')}>
        <View style={styles.row}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.level}>Level {shownLevel}</Text>
          </View>
          <View style={styles.stats}>
            <Text style={styles.coin}>{displayCoins}</Text>
            <Text style={styles.statLabel}>coins</Text>
          </View>
          <View style={styles.stats}>
            <Text style={styles.streak}>{player.streak}</Text>
            <Text style={styles.statLabel}>streak</Text>
          </View>
        </View>

        <View style={styles.xpTrack}>
          <Animated.View
            style={[
              styles.xpFill,
              preLevelUp && leveledUp && styles.xpFillReady,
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
          {preLevelUp && leveledUp
            ? `Level ${player.level} unlocked`
            : `${player.xp} / ${player.xpToNext} XP`}
        </Text>
      </Pressable>

      <LevelUpModal
        visible={stage === 'claim'}
        level={player.level}
        coinsEarned={coinsGained}
        xpEarned={xpGained}
        onClaim={() => setStage('settled')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 14,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.brandBlue, fontWeight: '700', fontSize: 16 },
  meta: { flex: 1 },
  name: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  level: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  stats: { alignItems: 'flex-end', minWidth: 44 },
  coin: { color: colors.textPrimary, fontWeight: '700', fontSize: 15 },
  streak: { color: colors.textPrimary, fontWeight: '700', fontSize: 15 },
  statLabel: { color: colors.textMuted, fontSize: 10 },
  xpTrack: {
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  xpFill: { height: '100%', backgroundColor: colors.brandBlue, borderRadius: radius.pill },
  xpFillReady: { backgroundColor: colors.rewardGold },
  xpLabel: { color: colors.textMuted, fontSize: 11 },
});
