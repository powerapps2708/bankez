import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

type Props = {
  onDone: () => void;
};

const FLOATS: { symbol: string; top?: number; bottom?: number; left?: number; right?: number; size: number; delay: number }[] = [
  { symbol: 'π', top: 72, left: 28, size: 28, delay: 0 },
  { symbol: '√', top: 96, right: 32, size: 26, delay: 120 },
  { symbol: 'Σ', bottom: 168, left: 40, size: 24, delay: 240 },
  { symbol: '×', bottom: 132, right: 44, size: 30, delay: 80 },
  { symbol: '÷', top: 210, left: 52, size: 22, delay: 160 },
  { symbol: '∞', bottom: 220, right: 56, size: 22, delay: 200 },
];

/** First-open WonderRank moment — soft white, island + maths. */
export function SplashScreen({ onDone }: Props) {
  const [visible, setVisible] = useState(true);
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0.88)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const floatAnims = useRef(FLOATS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(drift, {
            toValue: 1,
            duration: 4200,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(drift, {
            toValue: 0,
            duration: 4200,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
      ...floatAnims.map((anim, i) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(FLOATS[i].delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 2800 + i * 180,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 2800 + i * 180,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
    ]).start();

    const timer = setTimeout(() => {
      setVisible(false);
      onDone();
    }, 1700);
    return () => clearTimeout(timer);
  }, [onDone, fade, pop, drift, floatAnims]);

  if (!visible) return null;

  const bannerY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FFFEFB', '#F4FBF8', '#FAF8F4', '#EEF7F4']}
        locations={[0, 0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View style={[styles.bannerWrap, { transform: [{ translateY: bannerY }] }]}>
        <Image
          source={require('../../assets/wonderland_banner.jpg')}
          style={styles.banner}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['rgba(250,248,244,0.15)', 'rgba(250,248,244,0.75)', '#FAF8F4']}
          locations={[0, 0.55, 1]}
          style={styles.bannerFade}
        />
      </Animated.View>

      {FLOATS.map((f, i) => {
        const ty = floatAnims[i].interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
        return (
          <Animated.Text
            key={`${f.symbol}-${i}`}
            style={[
              styles.float,
              {
                top: f.top,
                bottom: f.bottom,
                left: f.left,
                right: f.right,
                fontSize: f.size,
                transform: [{ translateY: ty }],
              },
            ]}
          >
            {f.symbol}
          </Animated.Text>
        );
      })}

      <Animated.View style={[styles.center, { opacity: fade, transform: [{ scale: pop }] }]}>
        <View style={styles.markRing}>
          <Image source={require('../../assets/icon.png')} style={styles.mark} />
        </View>
        <Text style={styles.logo}>WonderRank</Text>
        <Text style={styles.tagline}>Wonderland for your aptitude grind</Text>
        <View style={styles.chips}>
          <Text style={styles.chip}>Maths</Text>
          <Text style={styles.chipDot}>·</Text>
          <Text style={styles.chip}>English</Text>
          <Text style={styles.chipDot}>·</Text>
          <Text style={styles.chip}>Reasoning</Text>
        </View>
        <ActivityIndicator color={colors.brandBlue} style={styles.loader} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FAF8F4',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    overflow: 'hidden',
  },
  bannerWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '48%',
  },
  banner: {
    width: '100%',
    height: '100%',
    opacity: 0.42,
  },
  bannerFade: {
    ...StyleSheet.absoluteFillObject,
  },
  float: {
    position: 'absolute',
    color: 'rgba(15,107,92,0.16)',
    fontWeight: '800',
  },
  center: { alignItems: 'center', paddingHorizontal: 28 },
  markRing: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#1A2330',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  mark: { width: 78, height: 78, borderRadius: 22 },
  logo: {
    color: colors.textPrimary,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  tagline: {
    color: colors.brandBlue,
    fontSize: 14,
    marginTop: 8,
    fontWeight: '600',
    textAlign: 'center',
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    gap: 6,
  },
  chip: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  chipDot: { color: colors.textMuted, fontSize: 12 },
  loader: { marginTop: 28 },
});
