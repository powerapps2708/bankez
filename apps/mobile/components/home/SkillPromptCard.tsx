import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import type { SkillToLevelUp } from '@/types';

type Props = {
  skill: SkillToLevelUp;
};

export function SkillPromptCard({ skill }: Props) {
  const topicLabel = skill.topic.replace(/-/g, ' ').toUpperCase();
  const vaultTitle = `${topicLabel} VAULT`;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>⚡ SKILL TO LEVEL UP</Text>
      <Text style={styles.title}>{topicLabel}</Text>
      <Text style={styles.mastery}>{skill.mastery}% mastery → {vaultTitle}</Text>
      <Button
        title="START QUEST"
        variant="secondary"
        onPress={() => {
          if (skill.questId) {
            router.push({ pathname: '/session', params: { type: 'quest', questId: skill.questId } });
          }
        }}
        disabled={!skill.questId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.worldPurple,
    gap: 10,
  },
  label: {
    color: colors.worldPurple,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  mastery: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
