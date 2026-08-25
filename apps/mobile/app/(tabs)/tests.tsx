import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { fetchMockTests } from '@/services/testsService';
import { useAuthStore } from '@/stores/authStore';

export default function TestsScreen() {
  const token = useAuthStore((s) => s.token);

  const { data: tests, isLoading } = useQuery({
    queryKey: ['mock-tests', token],
    queryFn: () => fetchMockTests(token!),
    enabled: Boolean(token),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Exam Mode</Text>
      <Text style={styles.sub}>Serious prep — zero game chrome during tests.</Text>

      <Text style={styles.section}>FULL MOCK TESTS</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.brandBlue} />
      ) : (
        (tests ?? []).map((test) => (
          <View key={test.id} style={styles.card}>
            <Text style={styles.cardTitle}>{test.title}</Text>
            <Text style={styles.cardMeta}>
              {test.totalQuestions} Q · {test.durationMinutes} min · -{test.negativeMarking} neg
            </Text>
            {test.lastScore !== null ? (
              <Text style={styles.lastScore}>Last score: {test.lastScore.toFixed(1)}</Text>
            ) : null}
            <Button
              title="START EXAM"
              onPress={() =>
                router.push({ pathname: '/session', params: { type: 'exam', testId: test.id } })
              }
            />
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceLight },
  content: { padding: 20, paddingTop: 56, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: '#111827' },
  sub: { color: '#6B7280', marginBottom: 8 },
  section: { color: '#374151', fontWeight: '800', letterSpacing: 1, fontSize: 12, marginTop: 8 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTitle: { fontWeight: '800', color: '#111827', fontSize: 17 },
  cardMeta: { color: '#6B7280', fontWeight: '600', fontSize: 13 },
  lastScore: { color: colors.brandBlue, fontWeight: '700' },
});
