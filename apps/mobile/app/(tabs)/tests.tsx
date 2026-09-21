import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { PlayfulBackdrop } from '@/components/ui/PlayfulBackdrop';
import { colors, elevation, radius, space } from '@/constants/colors';
import { fetchMockTests, type MockTestSummary } from '@/services/testsService';
import { useAuthStore } from '@/stores/authStore';

type Tab = 'full' | 'sectional' | 'previous';

const TABS: { id: Tab; label: string }[] = [
  { id: 'full', label: 'Full Mocks' },
  { id: 'sectional', label: 'Sectionals' },
  { id: 'previous', label: 'Previous' },
];

function filterTests(tests: MockTestSummary[], tab: Tab): MockTestSummary[] {
  if (tab === 'full') {
    return tests.filter((t) => /full/i.test(t.examType) || /full/i.test(t.title));
  }
  if (tab === 'sectional') {
    return tests.filter(
      (t) =>
        /sectional|drill|mini/i.test(t.examType) ||
        /sectional|drill|mini/i.test(t.title),
    );
  }
  // Only papers this user actually finished (API already scopes by auth user)
  return tests.filter((t) => Boolean(t.completed) && (t.attemptsCount ?? 0) > 0);
}

function statusLine(test: MockTestSummary): string {
  if (test.completed && test.lastScore != null && (test.attemptsCount ?? 0) > 0) {
    const best =
      test.bestScore != null && test.bestScore !== test.lastScore
        ? ` · best ${test.bestScore.toFixed(1)}`
        : '';
    return `Last ${test.lastScore.toFixed(1)}${best}`;
  }
  return 'Not attempted';
}

export default function TestsScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const [tab, setTab] = useState<Tab>('full');

  const { data: tests, isLoading } = useQuery({
    queryKey: ['mock-tests', token],
    queryFn: () => fetchMockTests(token!),
    enabled: Boolean(token),
  });

  const list = useMemo(() => filterTests(tests ?? [], tab), [tests, tab]);

  return (
    <View style={styles.container}>
      <PlayfulBackdrop variant="tests" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Mocks</Text>
            <Text style={styles.title}>Your Exam Journey</Text>
            <Text style={styles.sub}>Timed papers. Real exam rhythm.</Text>
          </View>
          <View style={styles.peak}>
            <Ionicons name="flag" size={18} color={colors.brandBlue} />
            <View style={styles.peakHill} />
          </View>
        </View>

        <View style={styles.segment}>
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[styles.segmentItem, on && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentLabel, on && styles.segmentLabelActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.brandBlue} style={styles.loader} />
        ) : (
          <View style={styles.timeline}>
            {list.map((test, i) => {
              const done = Boolean(test.completed) && (test.attemptsCount ?? 0) > 0 && test.lastScore != null;
              const last = i === list.length - 1;
              // Score is marks (can be fractional); map to a soft bar for visual progress only
              const progressPct =
                done && test.bestScore != null && test.totalQuestions > 0
                  ? Math.min(100, Math.max(8, Math.round((test.bestScore / test.totalQuestions) * 100)))
                  : 0;

              return (
                <View key={test.id} style={styles.row}>
                  <View style={styles.rail}>
                    <View style={[styles.dot, done && styles.dotDone]}>
                      <Text style={[styles.dotNum, done && styles.dotNumDone]}>{i + 1}</Text>
                    </View>
                    {!last ? <View style={styles.dash} /> : null}
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>{test.title}</Text>
                    <Text style={styles.cardMeta}>
                      {test.durationMinutes} min · {test.totalQuestions} Q · −{test.negativeMarking}
                    </Text>
                    {done ? (
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
                      </View>
                    ) : null}
                    <Text style={styles.status}>{statusLine(test)}</Text>
                    <Button
                      title={done ? 'Continue' : 'Start'}
                      variant={done ? 'primary' : 'outline'}
                      compact
                      onPress={() =>
                        router.push({
                          pathname: '/session',
                          params: { type: 'exam', testId: test.id },
                        })
                      }
                    />
                  </View>
                </View>
              );
            })}

            {list.length === 0 ? (
              <Text style={styles.empty}>
                {tab === 'previous'
                  ? 'No finished papers yet — start a mock to see it here.'
                  : 'No mocks in this lane yet.'}
              </Text>
            ) : null}

            <View style={styles.cheer}>
              <Ionicons name="trophy" size={18} color={colors.rewardGold} />
              <Text style={styles.cheerText}>You&apos;re doing great — keep the streak alive!</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.md, paddingBottom: space.xl, gap: 6 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  headerCopy: { flex: 1, gap: 1 },
  kicker: { color: colors.accent, fontSize: 11, fontWeight: '700' },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  sub: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  peak: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  peakHill: {
    position: 'absolute',
    bottom: -8,
    width: 40,
    height: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(15,107,92,0.15)',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    padding: 3,
    gap: 2,
    ...elevation.soft,
    marginBottom: space.sm,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentItemActive: { backgroundColor: colors.brandBlue },
  segmentLabel: { fontWeight: '600', color: colors.textMuted, fontSize: 11 },
  segmentLabelActive: { color: '#FFFFFF', fontWeight: '700' },
  loader: { marginTop: space.lg },
  timeline: { gap: 0 },
  row: { flexDirection: 'row', gap: space.sm },
  rail: { width: 24, alignItems: 'center' },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.brandBlue, borderColor: colors.brandBlue },
  dotNum: { color: colors.textMuted, fontWeight: '700', fontSize: 10 },
  dotNumDone: { color: '#FFFFFF' },
  dash: {
    flex: 1,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.cardBorder,
    marginVertical: 2,
    minHeight: 16,
  },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: 10,
    paddingHorizontal: space.md,
    gap: 4,
    marginBottom: space.sm,
    ...elevation.soft,
  },
  cardTitle: { color: colors.textPrimary, fontWeight: '700', fontSize: 14 },
  cardMeta: { color: colors.textMuted, fontSize: 11 },
  progressTrack: {
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: { height: '100%', backgroundColor: colors.accent },
  status: { color: colors.textSecondary, fontSize: 11, fontWeight: '500', marginBottom: 2 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 16, fontSize: 13, lineHeight: 18 },
  cheer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.goldTint,
    borderRadius: radius.lg,
    padding: space.md,
    marginTop: 4,
  },
  cheerText: { flex: 1, color: colors.textPrimary, fontWeight: '600', fontSize: 12 },
});
