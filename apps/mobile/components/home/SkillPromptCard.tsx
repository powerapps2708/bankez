import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import type { SkillToLevelUp } from '@/types';

type Props = {
  skill: SkillToLevelUp;
};

export function SkillPromptCard({ skill }: Props) {
  const remaining = skill.correctAnswersToMastery;
  const progress = Math.min(100, Math.round((skill.mastery / skill.masteryTarget) * 100));

  // A weakness quest is only created after wrong answers, so it often does not
  // exist. Plain topic practice is always available and is the useful default.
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
    <View style={styles.card}>
      <Text style={styles.label}>Keep working on</Text>
      <Text style={styles.title}>{skill.name}</Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress}%` }]} />
      </View>

      <Text style={styles.hint}>
        {skill.mastery}% mastery · about {remaining} more correct answer
        {remaining === 1 ? '' : 's'} to ace it
      </Text>

      <Pressable
        onPress={practise}
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
      >
        <Text style={styles.ctaLabel}>Practice this</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 6,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  track: {
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
    marginTop: 2,
  },
  fill: { height: '100%', backgroundColor: colors.brandBlue, borderRadius: radius.pill },
  hint: { color: colors.textSecondary, fontSize: 13 },
  cta: {
    marginTop: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: colors.textPrimary, fontWeight: '600', fontSize: 14 },
});
