import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← BACK</Text>
      </Pressable>
      <Text style={styles.title}>{subject.toUpperCase()} SKILL TREE</Text>

      <View style={styles.tabs}>
        {SUBJECTS.map((s) => (
          <Pressable
            key={s}
            onPress={() => router.setParams({ subject: s })}
            style={[styles.tab, subject === s && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, subject === s && styles.tabLabelActive]}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.neonCyan} />
      ) : (
        <View style={styles.tree}>
          {(nodes ?? []).map((node) => (
            <View key={node.id} style={styles.node}>
              <View style={[styles.orb, node.mastery !== null && node.mastery < 55 && styles.orbWeak]}>
                <Text style={styles.orbText}>{node.mastery ?? '—'}%</Text>
              </View>
              <View style={styles.nodeMeta}>
                <Text style={styles.nodeName}>{node.name}</Text>
                <Text style={styles.nodeSub}>{node.questionsSolved} questions solved</Text>
              </View>
              {node.mastery !== null && node.mastery < 55 ? (
                <Text style={styles.weakTag}>LEVEL UP</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, gap: 16 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '900', letterSpacing: 1 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  tabActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(6,182,212,0.15)' },
  tabLabel: { color: colors.textMuted, fontWeight: '700' },
  tabLabelActive: { color: colors.neonCyan },
  tree: { gap: 12 },
  node: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  orb: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brandBlueDark,
    borderWidth: 2,
    borderColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbWeak: { borderColor: colors.worldPurple },
  orbText: { color: colors.textPrimary, fontWeight: '900', fontSize: 12 },
  nodeMeta: { flex: 1, gap: 4 },
  nodeName: { color: colors.textPrimary, fontWeight: '800', fontSize: 16 },
  nodeSub: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  weakTag: { color: colors.worldPurple, fontWeight: '900', fontSize: 10, letterSpacing: 1 },
});
