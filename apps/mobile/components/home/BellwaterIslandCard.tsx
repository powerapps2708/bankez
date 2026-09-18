import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

export function BellwaterIslandCard() {
  if (!FEATURES.bellwaterAdventure) return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/bellwater-island')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name="boat-outline" size={22} color="#D7E8DE" />
      </View>
      <View style={styles.copy}>
        <Text style={styles.kicker}>YOUR ISLAND · LANDSCAPE</Text>
        <Text style={styles.title}>Wonderland</Text>
        <Text style={styles.sub}>Your private 3D island — gather, build, and explore. Progress saves to your account.</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#143042',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(215,232,222,0.18)',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { opacity: 0.9 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(215,232,222,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 2 },
  kicker: { color: 'rgba(215,232,222,0.7)', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: '#F5F0E6', fontSize: 17, fontWeight: '700' },
  sub: { color: 'rgba(245,240,230,0.72)', fontSize: 13, lineHeight: 18 },
});
