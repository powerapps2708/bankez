import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import type { QuestSummary } from '@/types';

type Props = {
  quest: QuestSummary;
};

export function ActiveQuestCard({ quest }: Props) {
  const pct = Math.min(100, (quest.progress / Math.max(quest.total, 1)) * 100);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.label}>Quest</Text>
        <Text style={styles.reward}>
          +{quest.rewards.coins} coins · +{quest.rewards.xp} XP
        </Text>
      </View>

      <Text style={styles.title}>{quest.title}</Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.progress}>
        {quest.progress} of {quest.total} done
      </Text>

      <Pressable
        onPress={() =>
          router.push({ pathname: '/session', params: { type: 'quest', questId: quest.id } })
        }
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
      >
        <Text style={styles.ctaLabel}>Continue quest</Text>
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
    gap: 8,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  reward: { color: colors.textMuted, fontSize: 11 },
  title: { color: colors.textPrimary, fontSize: 17, fontWeight: '600' },
  track: {
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.worldPurple },
  progress: { color: colors.textMuted, fontSize: 12 },
  cta: {
    marginTop: 2,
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
