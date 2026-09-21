import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius } from '@/constants/colors';
import { apiRequest } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { Subject } from '@/types';

interface SkillNode {
  id: string;
  name: string;
  slug: string;
  subject: string;
  mastery: number | null;
  questionsSolved: number;
}

const SUBJECTS: Subject[] = ['maths', 'english', 'reasoning'];

export default function SkillsScreen() {
  const { subject: paramSubject } = useLocalSearchParams<{ subject?: string }>();
  const subject = (paramSubject as Subject) ?? 'maths';
  const token = useAuthStore((s) => s.token);

  const { data: nodes, isLoading } = useQuery({
    queryKey: ['skills', subject, token],
    queryFn: () => apiRequest<SkillNode[]>(`/skills/tree/${subject}`, { token: token! }),
    enabled: Boolean(token),
  });

  return (
    <View style={styles.container}>
      <ScreenHeader title="Skill progress" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.segment}>
          {SUBJECTS.map((s) => (
            <Pressable
              key={s}
              onPress={() => router.setParams({ subject: s })}
              style={[styles.segmentItem, subject === s && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentLabel, subject === s && styles.segmentLabelActive]}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.textMuted} style={styles.loader} />
        ) : (
          <View style={styles.list}>
            {(nodes ?? []).map((node) => {
              const started = node.mastery !== null && (node.questionsSolved ?? 0) > 0;
              const mastery = started ? (node.mastery ?? 0) : 0;
              const weak = started && mastery < 55;
              return (
                <View key={node.id} style={styles.node}>
                  <View style={styles.nodeTop}>
                    <Text style={styles.nodeName}>{node.name}</Text>
                    <Text style={[styles.nodeMastery, weak && styles.nodeMasteryWeak]}>
                      {started ? `${mastery}%` : '—'}
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        weak && styles.fillWeak,
                        { width: `${started ? mastery : 0}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.nodeSub}>
                    {started
                      ? `${node.questionsSolved} practiced`
                      : 'Not practiced yet'}
                  </Text>
                </View>
              );
            })}
            {(nodes ?? []).length === 0 ? (
              <Text style={styles.empty}>Nothing tracked here yet.</Text>
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 32, gap: 12 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.md,
    padding: 3,
    gap: 3,
  },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
  segmentItemActive: { backgroundColor: colors.card },
  segmentLabel: { color: colors.textMuted, fontWeight: '500', fontSize: 13 },
  segmentLabelActive: { color: colors.textPrimary, fontWeight: '600' },
  loader: { marginTop: 24 },
  list: { gap: 8 },
  node: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  nodeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nodeName: { flex: 1, color: colors.textPrimary, fontWeight: '500', fontSize: 15 },
  nodeMastery: { color: colors.textPrimary, fontWeight: '600', fontSize: 14 },
  nodeMasteryWeak: { color: colors.errorSoft },
  track: { height: 4, borderRadius: radius.pill, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.brandBlue },
  fillWeak: { backgroundColor: colors.errorSoft },
  nodeSub: { color: colors.textMuted, fontSize: 12 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
});
