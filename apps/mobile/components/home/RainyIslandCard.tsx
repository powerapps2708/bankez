import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FEATURES } from '@/constants/featureFlags';

export function RainyIslandCard() {
  if (!FEATURES.rainyIsland) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Rainy Island"
      onPress={() => router.push('/rainy-island')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <LinearGradient colors={['#1B3A4B', '#0F2740', '#163024']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.copy}>
          <Text style={styles.kicker}>RAINY ISLAND</Text>
          <Text style={styles.title}>Something is missing</Text>
          <Text style={styles.sub}>Walk the rainy road. The village will not explain itself.</Text>
        </View>
        <Text style={styles.cta}>Enter</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: 20, overflow: 'hidden' },
  pressed: { opacity: 0.92 },
  card: {
    minHeight: 128,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  copy: { flex: 1, gap: 5, paddingRight: 12 },
  kicker: {
    color: 'rgba(226,236,245,0.78)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: { color: '#F8FAFC', fontSize: 22, fontWeight: '700' },
  sub: { color: 'rgba(226,236,245,0.84)', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  cta: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
    backgroundColor: 'rgba(11,18,32,0.35)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
