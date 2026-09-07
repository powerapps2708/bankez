import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { colors, radius } from '@/constants/colors';
import { fetchMockTests } from '@/services/testsService';
import { useAuthStore } from '@/stores/authStore';

export default function TestsScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);

  const { data: tests, isLoading } = useQuery({
    queryKey: ['mock-tests', token],
    queryFn: () => fetchMockTests(token!),
    enabled: Boolean(token),
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title="Tests" subtitle="Timed mocks with a clean, distraction-free screen." />

      {isLoading ? (
        <ActivityIndicator color={colors.textMuted} style={styles.loader} />
      ) : (
        <View style={styles.list}>
          {(tests ?? []).map((test) => (
            <View key={test.id} style={styles.card}>
              <Text style={styles.cardTitle}>{test.title}</Text>
              <Text style={styles.cardMeta}>
                {test.totalQuestions} questions · {test.durationMinutes} min · −{test.negativeMarking}{' '}
                negative
              </Text>
              {test.lastScore !== null ? (
                <Text style={styles.lastScore}>Last score {test.lastScore.toFixed(1)}</Text>
              ) : null}
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/session', params: { type: 'exam', testId: test.id } })
                }
                style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
              >
                <Text style={styles.ctaLabel}>Start exam</Text>
              </Pressable>
            </View>
          ))}
          {(tests ?? []).length === 0 ? (
            <Text style={styles.empty}>No mock tests available yet.</Text>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingBottom: 24, gap: 8 },
  loader: { marginTop: 24 },
  list: { gap: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardTitle: { fontWeight: '600', color: colors.textPrimary, fontSize: 15 },
  cardMeta: { color: colors.textMuted, fontSize: 12 },
  lastScore: { color: colors.textSecondary, fontSize: 12 },
  cta: {
    marginTop: 8,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
});
