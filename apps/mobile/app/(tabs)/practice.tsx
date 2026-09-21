import { router } from 'expo-router';
import { useState } from 'react';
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
import { PlayfulBackdrop } from '@/components/ui/PlayfulBackdrop';
import { colors, elevation, radius, space } from '@/constants/colors';
import { fetchPracticeTopics } from '@/services/practiceService';
import { useAuthStore } from '@/stores/authStore';
import { useHome } from '@/hooks/useHome';
import { PRACTICE_ROUND_SIZE, type Subject } from '@/types';

const SUBJECTS: { id: Subject; label: string }[] = [
  { id: 'maths', label: 'Maths' },
  { id: 'english', label: 'English' },
  { id: 'reasoning', label: 'Reasoning' },
];

const DIFFICULTIES = [
  { id: 'easy' as const, label: 'Easy' },
  { id: 'medium' as const, label: 'Medium' },
  { id: 'hard' as const, label: 'Hard' },
];

const COUNTS = [5, 10, 15, 20];

const MODES: { id: 'topic' | 'quick' | 'mixed' | 'weak' | 'random'; label: string }[] = [
  { id: 'topic', label: 'Topic' },
  { id: 'quick', label: 'Quick' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'weak', label: 'Weak' },
  { id: 'random', label: 'Random' },
];

const NODE_COLORS = [colors.nodeTeal, colors.nodeYellow, colors.nodeOrange];

export default function PracticeScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const [subject, setSubject] = useState<Subject>('maths');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [count, setCount] = useState(PRACTICE_ROUND_SIZE);
  const [mode, setMode] = useState<'topic' | 'quick' | 'mixed' | 'weak' | 'random'>('topic');
  const { data: home } = useHome();

  const { data: topics, isLoading } = useQuery({
    queryKey: ['practice-topics', subject, token],
    queryFn: () => fetchPracticeTopics(token!, subject),
    enabled: Boolean(token),
  });

  function startTopic(topicSlug?: string) {
    router.push({
      pathname: '/session',
      params: {
        type: 'practice',
        subject,
        ...(topicSlug ? { topic: topicSlug } : {}),
        difficulty,
        count: String(count),
        mode: topicSlug ? 'topic' : mode,
      },
    });
  }

  const level = home?.player.level ?? 1;

  return (
    <View style={styles.container}>
      <PlayfulBackdrop variant="practice" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Skill stages</Text>
            <Text style={styles.title}>Practice</Text>
          </View>
          <View style={styles.levelPill}>
            <Text style={styles.levelText}>Lv {level}</Text>
          </View>
        </View>
        <Text style={styles.sub}>Subject → topic → difficulty → start.</Text>

        <View style={styles.segment}>
          {SUBJECTS.map((s) => {
            const on = subject === s.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => setSubject(s.id)}
                style={[styles.segmentItem, on && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentLabel, on && styles.segmentLabelActive]}>{s.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.filterLabel}>Mode</Text>
        <View style={styles.chipRow}>
          {MODES.map((m) => {
            const on = mode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setMode(m.id)}
                style={[styles.chip, on && styles.chipOn]}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.filterLabel}>Difficulty</Text>
        <View style={styles.chipRow}>
          {DIFFICULTIES.map((d) => {
            const on = difficulty === d.id;
            return (
              <Pressable
                key={d.id}
                onPress={() => setDifficulty(d.id)}
                style={[styles.chip, on && styles.chipOn]}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{d.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.filterLabel}>Questions</Text>
        <View style={styles.chipRow}>
          {COUNTS.map((n) => {
            const on = count === n;
            return (
              <Pressable key={n} onPress={() => setCount(n)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>

        {mode !== 'topic' ? (
          <Pressable
            onPress={() => startTopic()}
            style={({ pressed }) => [styles.startWide, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.startWideLabel}>
              Start {mode} practice · {count}Q · {difficulty}
            </Text>
          </Pressable>
        ) : null}

        {isLoading ? (
          <ActivityIndicator color={colors.brandBlue} style={styles.loader} />
        ) : (
          <View style={styles.path}>
            {(topics ?? []).map((topic, i) => {
              const mastery = topic.mastery ?? 0;
              const started = topic.mastery !== null;
              const nodeColor = started ? NODE_COLORS[i % NODE_COLORS.length] : colors.nodeLocked;
              const last = i === (topics?.length ?? 0) - 1;

              return (
                <View key={topic.slug} style={styles.stageRow}>
                  <View style={styles.rail}>
                    <View style={[styles.node, { backgroundColor: nodeColor }]}>
                      <Text style={styles.nodeNum}>{i + 1}</Text>
                    </View>
                    {!last ? <View style={styles.railLine} /> : null}
                  </View>

                  <View style={[styles.stageCard, !started && styles.stageCardMuted]}>
                    <View style={styles.stageCopy}>
                      <Text style={styles.stageTitle}>{topic.name}</Text>
                      <View style={styles.masteryTrack}>
                        <View
                          style={[
                            styles.masteryFill,
                            {
                              width: `${Math.min(100, mastery)}%`,
                              backgroundColor: nodeColor,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.stageMeta}>
                        {started
                          ? `${mastery}% mastery · ${count} Q · ${difficulty}`
                          : `${topic.questionCount} in bank · ${count} Q · ${difficulty}`}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void startTopic(topic.slug)}
                      style={({ pressed }) => [styles.goBtn, pressed && { opacity: 0.85 }]}
                    >
                      <Text style={styles.goLabel}>Go</Text>
                      <Text style={styles.goChevron}>›</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {(topics ?? []).length === 0 ? (
              <Text style={styles.empty}>No topics here yet.</Text>
            ) : null}

            <View style={styles.footerBanner}>
              <Text style={styles.footerText}>Only validated questions appear in practice</Text>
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
  },
  kicker: { color: colors.accent, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  levelPill: {
    backgroundColor: colors.goldTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  levelText: { color: colors.textPrimary, fontWeight: '800', fontSize: 12 },
  sub: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
  filterLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 4,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    ...elevation.soft,
  },
  chipOn: { backgroundColor: colors.brandBlue },
  chipText: { color: colors.textMuted, fontWeight: '600', fontSize: 12 },
  chipTextOn: { color: '#FFFFFF' },
  startWide: {
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginVertical: 8,
  },
  startWideLabel: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    padding: 3,
    gap: 3,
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
  segmentLabel: { fontWeight: '600', color: colors.textMuted, fontSize: 12 },
  segmentLabelActive: { color: '#FFFFFF', fontWeight: '700' },
  loader: { marginTop: space.lg },
  path: { gap: 0 },
  stageRow: { flexDirection: 'row', gap: space.sm, minHeight: 72 },
  rail: { width: 28, alignItems: 'center' },
  node: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeNum: { color: '#FFF', fontWeight: '800', fontSize: 11 },
  railLine: { flex: 1, width: 2, backgroundColor: colors.divider, marginVertical: 2 },
  stageCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 10,
    gap: 8,
    marginBottom: 8,
    ...elevation.soft,
  },
  stageCardMuted: { opacity: 0.85 },
  stageCopy: { flex: 1, gap: 4 },
  stageTitle: { color: colors.textPrimary, fontWeight: '700', fontSize: 14 },
  masteryTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  masteryFill: { height: 4, borderRadius: 2 },
  stageMeta: { color: colors.textMuted, fontSize: 11 },
  goBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandBlue,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    gap: 2,
  },
  goLabel: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  goChevron: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 24 },
  footerBanner: {
    marginTop: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.card,
  },
  footerText: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});
