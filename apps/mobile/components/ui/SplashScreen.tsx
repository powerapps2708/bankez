import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, gradients } from '@/constants/colors';

type Props = {
  onDone: () => void;
};

export function SplashScreen({ onDone }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onDone();
    }, 1800);
    return () => clearTimeout(timer);
  }, [onDone]);

  if (!visible) return null;

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <Text style={styles.logo}>BANKEZ</Text>
      <Text style={styles.tagline}>Your prep. Your world.</Text>
      <ActivityIndicator color={colors.neonCyan} style={styles.loader} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  logo: {
    color: colors.textPrimary,
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: 6,
  },
  tagline: {
    color: colors.textSecondary,
    fontSize: 16,
    fontStyle: 'italic',
    marginTop: 12,
  },
  loader: { marginTop: 32 },
});
