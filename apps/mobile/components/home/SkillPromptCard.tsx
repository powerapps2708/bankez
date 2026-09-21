import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';
import type { SkillToLevelUp } from '@/types';

type Props = {
  skill: SkillToLevelUp;
  compact?: boolean;
};

export function SkillPromptCard({ skill, compact }: Props) {
  const remaining = skill.correctAnswersToMastery;
  const progress = Math.min(100, Math.round((skill.mastery / skill.masteryTarget) * 100));

  function practise() {
    if (skill.questId) {
      router.push({ pathname: '/session', params: { type: 'quest', questId: skill.questId } });
      return;
    }
    router.push({
      pathname: '/session',
      params: { type: 'practice', subject: skill.subject, topic: skill.topic },
    });
  }

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <Text style={styles.label}>Boost this skill</Text>
      <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={compact ? 2 : 3}>
        {skill.name}
      </Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress}%` }]} />
      </View>

      <Text style={styles.hint} numberOfLines={2}>
        {skill.mastery}% · ~{remaining} more
      </Text>

      <Pressable
        onPress={practise}
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
      >
        <Text style={styles.ctaLabel}>Practice</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.sm,
    ...elevation.soft,
  },
  cardCompact: {
    flex: 1,
    padding: space.md,
    gap: 6,
  },
  label: {
    color: colors.nodeOrange,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  titleCompact: { fontSize: 14, lineHeight: 18 },
  track: {
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
    marginTop: 2,
  },
  fill: { height: '100%', backgroundColor: colors.nodeOrange, borderRadius: radius.pill },
  hint: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  cta: {
    marginTop: 2,
    backgroundColor: colors.goldTint,
    borderRadius: radius.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: colors.textPrimary, fontWeight: '700', fontSize: 13 },
});
