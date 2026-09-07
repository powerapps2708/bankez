import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { gradients } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

export function SeeMyWorldButton() {
  if (!FEATURES.myWorld) return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/my-world')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <LinearGradient colors={[...gradients.brand]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.copy}>
          <Text style={styles.kicker}>MY WORLD</Text>
          <Text style={styles.title}>Enter your world</Text>
          <Text style={styles.sub}>Walk, build, and explore — landscape mode</Text>
        </View>
        <Text style={styles.cta}>Open</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: 20, overflow: 'hidden' },
  pressed: { opacity: 0.92 },
  card: {
    minHeight: 132,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  copy: { flex: 1, gap: 6, paddingRight: 12 },
  kicker: {
    color: 'rgba(248,250,252,0.78)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  sub: { color: 'rgba(248,250,252,0.82)', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  cta: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
    backgroundColor: 'rgba(11,18,32,0.28)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
