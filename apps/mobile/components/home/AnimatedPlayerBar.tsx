import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Animated, StyleSheet, Text, View } from 'react-native';
import { LevelUpModal } from '@/components/rewards/LevelUpModal';
import { colors, elevation, radius, space } from '@/constants/colors';
import { useCountUp } from '@/hooks/useCountUp';
import type { PlayerSummary } from '@/types';

type Props = {
  displayName: string;
  player: PlayerSummary;
  animateFrom?: PlayerSummary | null;
};

type Stage = 'coins' | 'claim' | 'settled';

const COIN_COUNT_MS = 900;

/** Soft wave track for XP — curvy feel without SVG. */
function WhimsicalXpBar({
  progress,
  animatedWidth,
  ready,
}: {
  progress: number;
  animatedWidth: Animated.Value;
  ready: boolean;
}) {
  const spark = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(spark, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(spark, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [spark]);

  const twinkle = spark.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });

  return (
    <View style={xpStyles.wrap}>
      <Animated.View style={[xpStyles.spark, xpStyles.sparkA, { opacity: twinkle }]} />
      <Animated.View style={[xpStyles.spark, xpStyles.sparkB, { opacity: twinkle }]} />
      <Animated.View style={[xpStyles.spark, xpStyles.sparkC, { opacity: twinkle }]} />

      {/* Wavy layered track */}
      <View style={xpStyles.waveShadow} />
      <View style={xpStyles.track}>
        <Animated.View
          style={[
            xpStyles.fill,
            ready && xpStyles.fillReady,
            {
              width: animatedWidth.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        >
          <View style={xpStyles.fillBubble} />
          <View style={[xpStyles.fillBubble, xpStyles.fillBubbleB]} />
        </Animated.View>
      </View>
      <View style={xpStyles.waveTip} pointerEvents="none" />
      <Text style={xpStyles.pct}>{Math.round(progress)}%</Text>
    </View>
  );
}

export function AnimatedPlayerBar({ displayName, player, animateFrom }: Props) {
  const shouldAnimate = Boolean(animateFrom);
  const leveledUp = Boolean(animateFrom && animateFrom.level < player.level);

  const [stage, setStage] = useState<Stage>(() => (leveledUp ? 'coins' : 'settled'));

  useEffect(() => {
    setStage(leveledUp ? 'coins' : 'settled');
  }, [leveledUp, animateFrom]);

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

  const shownLevel = stage === 'settled' ? player.level : (animateFrom?.level ?? player.level);
  const preLevelUp = stage !== 'settled';

  const xpPercent = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));
  const xpFromPercent = animateFrom
    ? Math.min(100, Math.round((animateFrom.xp / animateFrom.xpToNext) * 100))
    : xpPercent;

  const targetPercent = preLevelUp ? 100 : xpPercent;

  const barWidth = useRef(new Animated.Value(xpFromPercent)).current;
  useEffect(() => {
    if (stage === 'settled' && leveledUp) {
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
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.level}>Lv {shownLevel}</Text>
          </View>
          <View style={styles.coinPill}>
            <View style={styles.coinIcon}>
              <Text style={styles.coinMark}>₹</Text>
            </View>
            <Text style={styles.coin}>{displayCoins}</Text>
          </View>
        </View>

        <WhimsicalXpBar
          progress={targetPercent}
          animatedWidth={barWidth}
          ready={Boolean(preLevelUp && leveledUp)}
        />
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

const xpStyles = StyleSheet.create({
  wrap: {
    marginTop: 4,
    height: 22,
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.rewardGold,
  },
  sparkA: { top: 0, left: '18%' },
  sparkB: { top: 2, left: '48%', width: 4, height: 4 },
  sparkC: { top: -1, right: '12%', width: 6, height: 6, backgroundColor: colors.accent },
  waveShadow: {
    position: 'absolute',
    left: 0,
    right: 28,
    top: 11,
    height: 10,
    borderRadius: 20,
    backgroundColor: colors.pastelMint,
    transform: [{ scaleY: 1.15 }, { rotate: '-1.2deg' }],
  },
  track: {
    height: 10,
    borderRadius: 20,
    backgroundColor: colors.divider,
    overflow: 'hidden',
    marginRight: 28,
    transform: [{ rotate: '-1.2deg' }],
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 20,
    overflow: 'hidden',
  },
  fillReady: { backgroundColor: colors.rewardGold },
  fillBubble: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.35)',
    top: -3,
    right: 8,
  },
  fillBubbleB: { width: 8, height: 8, right: 28, top: 1, opacity: 0.5 },
  waveTip: {
    position: 'absolute',
    right: 26,
    top: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accentSoft,
  },
  pct: {
    position: 'absolute',
    right: 0,
    top: 2,
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
  },
});

const styles = StyleSheet.create({
  card: {
    gap: space.sm,
    padding: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    ...elevation.soft,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.brandBlue, fontWeight: '800', fontSize: 17 },
  meta: { flex: 1, gap: 2 },
  name: { color: colors.textPrimary, fontWeight: '700', fontSize: 16 },
  level: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.goldTint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  coinIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.rewardGold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F5D06A',
  },
  coinMark: { color: '#FFF8E7', fontSize: 9, fontWeight: '900' },
  coin: { color: colors.textPrimary, fontWeight: '800', fontSize: 14 },
  xpLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
});
