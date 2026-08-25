import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

const CONFETTI = ['🌟', '✨', '🪙', '🎯', '💫', '🏆'];

type Props = {
  active: boolean;
};

export function PerfectScoreCelebration({ active }: Props) {
  const pulse = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    ).start();
    Animated.spring(burst, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [active, pulse, burst]);

  if (!active) return null;

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const burstScale = burst.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Animated.View style={[styles.burst, { transform: [{ scale: burstScale }], opacity: burst }]}>
        {CONFETTI.map((emoji, i) => {
          const angle = (i / CONFETTI.length) * Math.PI * 2;
          const radius = 72;
          return (
            <Text
              key={i}
              style={[
                styles.confetti,
                {
                  left: 80 + Math.cos(angle) * radius,
                  top: 40 + Math.sin(angle) * radius,
                },
              ]}
            >
              {emoji}
            </Text>
          );
        })}
      </Animated.View>
      <Animated.Text style={[styles.perfectBanner, { transform: [{ scale }] }]}>
        PERFECT SCORE!
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 160, alignItems: 'center' },
  burst: { position: 'absolute', width: 160, height: 120 },
  confetti: { position: 'absolute', fontSize: 22 },
  perfectBanner: {
    marginTop: 118,
    color: colors.rewardGold,
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 2,
    textShadowColor: 'rgba(255,176,32,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
});
