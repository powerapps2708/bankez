import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '@/constants/colors';

type Props = {
  variant?: 'home' | 'practice' | 'tests' | 'auth' | 'compete' | 'islands';
  style?: ViewStyle;
};

/** Soft pastel blobs — whimsical without competing with content. */
export function PlayfulBackdrop({ variant = 'home', style }: Props) {
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 12000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 12000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [drift]);

  const y = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -12] });

  const palette =
    variant === 'practice'
      ? [colors.pastelMint, colors.pastelCream, colors.pastelBlue]
      : variant === 'tests'
        ? [colors.pastelCream, colors.pastelMint, colors.pastelPink]
        : variant === 'compete'
          ? [colors.pastelPink, colors.pastelMint, colors.pastelCream]
          : variant === 'islands'
            ? [colors.pastelMint, colors.pastelBlue, colors.pastelCream]
            : variant === 'auth'
              ? [colors.pastelMint, colors.pastelCream, colors.pastelBlue]
              : [colors.pastelMint, colors.pastelCream, colors.pastelPink];

  return (
    <View pointerEvents="none" style={[styles.root, style]}>
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        <View style={[styles.blob, styles.blobA, { backgroundColor: palette[0] }]} />
        <View style={[styles.blob, styles.blobB, { backgroundColor: palette[1] }]} />
        <View style={[styles.blob, styles.blobC, { backgroundColor: palette[2] }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  blob: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.85,
  },
  blobA: { width: 280, height: 280, top: -100, right: -70 },
  blobB: { width: 220, height: 220, top: 240, left: -100 },
  blobC: { width: 190, height: 190, bottom: 60, right: -80 },
});
