import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FEATURES } from '@/constants/featureFlags';

export function BurningCanyonCard() {
  if (!FEATURES.rainyIsland) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Burning Canyon"
      onPress={() => router.push('/burning-canyon')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <LinearGradient colors={['#5A1E12', '#3A120C', '#1A0C0A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.copy}>
          <Text style={styles.kicker}>ISLAND 2</Text>
          <Text style={styles.title}>Douse the embers</Text>
          <Text style={styles.sub}>Five vents still burn. Stamp them. Open the forge.</Text>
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
    color: 'rgba(255,214,186,0.78)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: { color: '#FFF7F2', fontSize: 22, fontWeight: '700' },
  sub: { color: 'rgba(255,226,210,0.84)', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  cta: {
    color: '#FFF7F2',
    fontWeight: '600',
    fontSize: 13,
    backgroundColor: 'rgba(26,12,10,0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
