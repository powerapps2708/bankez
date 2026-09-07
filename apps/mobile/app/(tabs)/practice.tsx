import { router } from 'expo-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { colors, radius } from '@/constants/colors';
import { fetchPracticeTopics } from '@/services/practiceService';
import { useAuthStore } from '@/stores/authStore';
import { PRACTICE_ROUND_SIZE, type Subject } from '@/types';

const SUBJECTS: { id: Subject; label: string }[] = [
  { id: 'maths', label: 'Maths' },
  { id: 'english', label: 'English' },
  { id: 'reasoning', label: 'Reasoning' },
];

export default function PracticeScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const [subject, setSubject] = useState<Subject>('maths');

  const { data: topics, isLoading } = useQuery({
    queryKey: ['practice-topics', subject, token],
    queryFn: () => fetchPracticeTopics(token!, subject),
    enabled: Boolean(token),
  });

  function startTopic(topicSlug: string) {
    router.push({ pathname: '/session', params: { type: 'practice', subject, topic: topicSlug } });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title="Practice" subtitle="Pick a topic and go at your own pace." />

      <View style={styles.segment}>
        {SUBJECTS.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => setSubject(s.id)}
            style={[styles.segmentItem, subject === s.id && styles.segmentItemActive]}
          >
            <Text style={[styles.segmentLabel, subject === s.id && styles.segmentLabelActive]}>
              {s.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.textMuted} style={styles.loader} />
      ) : (
        <>
          <SectionLabel hint={topics?.length ? `${topics.length} topics` : undefined}>
            Topics
          </SectionLabel>
          <View style={styles.list}>
            {(topics ?? []).map((topic) => (
              <Pressable
                key={topic.slug}
                onPress={() => void startTopic(topic.slug)}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              >
                <View style={styles.cardMeta}>
                  <Text style={styles.cardTitle}>{topic.name}</Text>
                  {/* The bank holds far more than one round, so showing its
                      size only made people expect a 58-question test. */}
                  <Text style={styles.cardSub}>
                    {PRACTICE_ROUND_SIZE} questions per round
                    {topic.mastery !== null ? ` · ${topic.mastery}% mastery` : ''}
                  </Text>
                </View>
                <Text style={styles.start}>Start</Text>
              </Pressable>
            ))}
            {(topics ?? []).length === 0 ? (
              <Text style={styles.empty}>No topics here yet.</Text>
            ) : null}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingBottom: 24, gap: 12 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.md,
    padding: 3,
    gap: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  segmentItemActive: { backgroundColor: colors.card },
  segmentLabel: { fontWeight: '500', color: colors.textMuted, fontSize: 13 },
  segmentLabelActive: { color: colors.textPrimary, fontWeight: '600' },
  loader: { marginTop: 24 },
  list: { gap: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pressed: { opacity: 0.85 },
  cardMeta: { flex: 1, gap: 2 },
  cardTitle: { fontWeight: '600', color: colors.textPrimary, fontSize: 15 },
  cardSub: { color: colors.textMuted, fontSize: 12 },
  start: { color: colors.brandBlue, fontWeight: '600', fontSize: 14 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
});
