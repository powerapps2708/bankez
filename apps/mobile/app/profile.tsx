import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SeeMyWorldButton } from '@/components/home/SeeMyWorldButton';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { useHome } from '@/hooks/useHome';
import { useAuthStore } from '@/stores/authStore';

type Row = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
};

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const { data: home } = useHome();

  const rows: Row[] = [];
  if (FEATURES.locker) {
    rows.push({
      key: 'locker',
      label: 'My locker',
      icon: 'shirt-outline',
      onPress: () => router.push('/locker'),
    });
  }
  rows.push(
    {
      key: 'bookmarks',
      label: 'Saved questions',
      icon: 'bookmark-outline',
      onPress: () => router.push('/bookmarks'),
    },
    {
      key: 'skills',
      label: 'Skill progress',
      icon: 'stats-chart-outline',
      onPress: () => router.push('/skills'),
    },
    {
      key: 'signout',
      label: 'Sign out',
      icon: 'log-out-outline',
      destructive: true,
      onPress: () => {
        void signOut();
        router.replace('/(auth)/login');
      },
    },
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          {home?.character ? (
            <CharacterRenderer layers={home.character.equippedLayers} size="lg" />
          ) : null}
          <Text style={styles.name}>{user?.displayName ?? 'Player'}</Text>
          <Text style={styles.exam}>{user?.targetExam ?? 'Exam not set'}</Text>
          {home ? (
            <View style={styles.stats}>
              <Stat value={`${home.player.level}`} label="Level" />
              <Stat value={`${home.player.coins}`} label="Coins" />
              <Stat value={`${home.player.streak}`} label="Streak" />
            </View>
          ) : null}
        </View>

        {(user?.focusSubjects ?? []).length > 0 ? (
          <View style={styles.chips}>
            {(user?.focusSubjects ?? []).map((s) => (
              <View key={s} style={styles.chip}>
                <Text style={styles.chipText}>{s}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <SeeMyWorldButton />

        <View style={styles.list}>
          {rows.map((row, i) => (
            <Pressable
              key={row.key}
              onPress={row.onPress}
              style={({ pressed }) => [
                styles.row,
                i > 0 && styles.rowBorder,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={row.icon}
                size={18}
                color={row.destructive ? colors.errorSoft : colors.textSecondary}
              />
              <Text style={[styles.rowLabel, row.destructive && styles.rowLabelDanger]}>
                {row.label}
              </Text>
              {!row.destructive ? (
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 32, gap: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 18,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  name: { color: colors.textPrimary, fontSize: 19, fontWeight: '600', marginTop: 4 },
  exam: { color: colors.textMuted, fontSize: 13 },
  stats: { flexDirection: 'row', gap: 28, marginTop: 12 },
  stat: { alignItems: 'center' },
  statValue: { color: colors.textPrimary, fontWeight: '600', fontSize: 17 },
  statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  chipText: { color: colors.textSecondary, fontSize: 12, textTransform: 'capitalize' },
  list: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { backgroundColor: colors.surface },
  rowLabel: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '500' },
  rowLabelDanger: { color: colors.errorSoft },
});
