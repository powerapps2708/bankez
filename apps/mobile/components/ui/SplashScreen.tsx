import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

type Props = {
  onDone: () => void;
};

export function SplashScreen({ onDone }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onDone();
    }, 1400);
    return () => clearTimeout(timer);
  }, [onDone]);

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Image source={require('../../assets/icon.png')} style={styles.mark} />
      <Text style={styles.logo}>Bankez</Text>
      <Text style={styles.tagline}>Exam prep, made simple.</Text>
      <ActivityIndicator color={colors.textMuted} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  mark: { width: 72, height: 72, borderRadius: 18, marginBottom: 16 },
  logo: { color: colors.textPrimary, fontSize: 26, fontWeight: '700', letterSpacing: 0.5 },
  tagline: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  loader: { marginTop: 28 },
});
