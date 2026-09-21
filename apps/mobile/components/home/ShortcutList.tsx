import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';

/** Side-by-side Skill tree + Saved — no Wonderland duplicate. */
export function ShortcutList() {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/skills')}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={[styles.icon, { backgroundColor: colors.brandTint }]}>
          <Ionicons name="stats-chart-outline" size={20} color={colors.brandBlue} />
        </View>
        <Text style={styles.label}>Skill tree</Text>
        <Text style={styles.hint}>Topic mastery</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/bookmarks')}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={[styles.icon, { backgroundColor: colors.pastelPink }]}>
          <Ionicons name="bookmark-outline" size={20} color={colors.nodeOrange} />
        </View>
        <Text style={styles.label}>Saved</Text>
        <Text style={styles.hint}>Bookmarks</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.md,
    gap: 4,
    ...elevation.soft,
  },
  pressed: { opacity: 0.88 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  label: { color: colors.textPrimary, fontWeight: '700', fontSize: 14 },
  hint: { color: colors.textMuted, fontSize: 11 },
});
