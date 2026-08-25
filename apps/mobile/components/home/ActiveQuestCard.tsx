import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import type { QuestSummary } from '@/types';

type Props = {
  quest: QuestSummary;
};

export function ActiveQuestCard({ quest }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>⚡ ACTIVE QUEST</Text>
      <Text style={styles.title}>{quest.title}</Text>
      <Text style={styles.progress}>
        {quest.progress}/{quest.total}
      </Text>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, (quest.progress / Math.max(quest.total, 1)) * 100)}%` },
          ]}
        />
      </View>
      <Text style={styles.reward}>
        Reward: +{quest.rewards.coins} 🪙 +{quest.rewards.xp} XP
      </Text>
      <Button
        title="CONTINUE QUEST"
        onPress={() => router.push({ pathname: '/session', params: { type: 'quest', questId: quest.id } })}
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
  label: { color: colors.worldPurple, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: '800' },
  progress: { color: colors.textSecondary, fontWeight: '700' },
  track: { height: 6, borderRadius: 999, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.worldPurple },
  reward: { color: colors.rewardGold, fontWeight: '600', fontSize: 13 },
});
