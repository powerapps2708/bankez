import { router } from 'expo-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { fetchPracticeTopics } from '@/services/practiceService';
import { useAuthStore } from '@/stores/authStore';
import type { Subject } from '@/types';

const SUBJECTS: { id: Subject; label: string }[] = [
  { id: 'maths', label: 'Maths' },
  { id: 'english', label: 'English' },
  { id: 'reasoning', label: 'Reasoning' },
];

export default function PracticeScreen() {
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Practice</Text>
      <View style={styles.tabs}>
        {SUBJECTS.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => setSubject(s.id)}
            style={[styles.tab, subject === s.id && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, subject === s.id && styles.tabLabelActive]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.brandBlue} />
      ) : (
        <View style={styles.list}>
          {(topics ?? []).map((topic) => (
            <View key={topic.slug} style={styles.card}>
              <View style={styles.cardMeta}>
                <Text style={styles.cardTitle}>{topic.name}</Text>
                <Text style={styles.cardSub}>
                  {topic.questionCount} Qs · {topic.mastery !== null ? `${topic.mastery}%` : '—'} mastery
                </Text>
              </View>
              <Button title="START" onPress={() => void startTopic(topic.slug)} />
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceLight },
  content: { padding: 20, paddingTop: 56, gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#111827' },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
  },
  tabActive: { backgroundColor: colors.brandBlue },
  tabLabel: { fontWeight: '700', color: '#374151' },
  tabLabelActive: { color: '#FFFFFF' },
  list: { gap: 10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardMeta: { flex: 1, gap: 4 },
  cardTitle: { fontWeight: '800', color: '#111827', fontSize: 16 },
  cardSub: { color: '#6B7280', fontSize: 13, fontWeight: '600' },
});
