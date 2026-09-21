import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellwaterIslandCard } from '@/components/home/BellwaterIslandCard';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

const LOCKED = [
  { id: 'frozen_kingdom', name: 'Frozen Kingdom', tease: 'Fresh footprints vanish into the snow.' },
];

export default function IslandsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Text style={styles.kicker}>ADVENTURE</Text>
      <Text style={styles.title}>Your islands</Text>
      <Text style={styles.sub}>
        Unlock islands with WonderRank coins. Wonderland is your private PlayCanvas island.
      </Text>

      {FEATURES.bellwaterAdventure ? <BellwaterIslandCard /> : null}

      {LOCKED.map((island) => (
        <View key={island.id} style={styles.locked}>
          <View style={styles.lockedCopy}>
            <Text style={styles.lockedName}>{island.name}</Text>
            <Text style={styles.lockedTease}>{island.tease}</Text>
          </View>
          <Ionicons name="lock-closed" size={16} color={colors.textMuted} />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingBottom: 28, gap: 12 },
  kicker: { color: colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.textPrimary, fontSize: 26, fontWeight: '700' },
  sub: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginBottom: 4 },
  locked: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    opacity: 0.72,
  },
  lockedCopy: { flex: 1, gap: 4 },
  lockedName: { color: colors.textPrimary, fontSize: 16, fontWeight: '600' },
  lockedTease: { color: colors.textMuted, fontSize: 13 },
});
