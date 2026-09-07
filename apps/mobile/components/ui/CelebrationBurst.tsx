import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors, radius } from '@/constants/colors';

const SPARKLE_COLORS = [colors.brandBlue, colors.rewardGold, colors.successGreen, colors.worldPurple];

type Sparkle = {
  angle: number;
  distance: number;
  size: number;
  color: string;
  delay: number;
};

/** New arrangement on every mount, so the same screen never celebrates twice the same way. */
function makeSparkles(count: number): Sparkle[] {
  return Array.from({ length: count }, (_, i) => {
    const spread = (i / count) * Math.PI * 2;
    return {
      angle: spread + (Math.random() - 0.5) * 0.7,
      distance: 54 + Math.random() * 42,
      size: 3 + Math.random() * 4,
      color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
      delay: Math.random() * 320,
    };
  });
}

function Sparkle({ sparkle, size }: { sparkle: Sparkle; size: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(sparkle.delay),
      Animated.timing(progress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [progress, sparkle.delay]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: size / 2 - sparkle.size / 2,
        top: size / 2 - sparkle.size / 2,
        width: sparkle.size,
        height: sparkle.size,
        borderRadius: sparkle.size / 2,
        backgroundColor: sparkle.color,
        opacity: progress.interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, 1, 0],
        }),
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.cos(sparkle.angle) * sparkle.distance],
            }),
          },
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.sin(sparkle.angle) * sparkle.distance],
            }),
          },
          { scale: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 0.5] }) },
        ],
      }}
    />
  );
}

function Ring({ size, delay, color }: { size: number; delay: number; color: string }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [progress, delay]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1,
        borderColor: color,
        opacity: progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }),
        transform: [
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.35] }) },
        ],
      }}
    />
  );
}

type Props = {
  active: boolean;
  /** Diameter of the effect. Children sit centred inside it. */
  size?: number;
  sparkleCount?: number;
  tint?: string;
  children?: React.ReactNode;
};

/**
 * Expanding rings and drifting sparks behind whatever it wraps. Everything is a
 * plain View — no emoji, no overlay — so it can't collide with nearby text.
 */
export function CelebrationBurst({
  active,
  size = 190,
  sparkleCount = 12,
  tint = colors.brandBlue,
  children,
}: Props) {
  const sparkles = useMemo(() => (active ? makeSparkles(sparkleCount) : []), [active, sparkleCount]);
  const pop = useRef(new Animated.Value(active ? 0 : 1)).current;

  useEffect(() => {
    if (!active) return;
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, [active, pop]);

  if (!active) return <>{children}</>;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <View style={[styles.glow, { width: size * 0.62, height: size * 0.62, backgroundColor: tint }]} />
      <Ring size={size * 0.72} delay={0} color={tint} />
      <Ring size={size * 0.72} delay={730} color={tint} />
      <Ring size={size * 0.72} delay={1460} color={tint} />

      {sparkles.map((sparkle, i) => (
        <Sparkle key={i} sparkle={sparkle} size={size} />
      ))}

      <Animated.View style={{ transform: [{ scale: pop }] }}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    borderRadius: radius.pill,
    opacity: 0.07,
  },
});
