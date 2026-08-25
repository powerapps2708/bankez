import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import type { MissionSummary } from '@/types';

type Props = {
  mission: MissionSummary;
};

export function DailyMissionCard({ mission }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>⚡ DAILY MISSION</Text>
      <Text style={styles.title}>{mission.title}</Text>
      <Text style={styles.progress}>
        {mission.progress}/{mission.total}
      </Text>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, (mission.progress / Math.max(mission.total, 1)) * 100)}%` },
          ]}
        />
      </View>
      <Text style={styles.reward}>
        Reward: +{mission.rewards.coins} 🪙 +{mission.rewards.xp} XP
      </Text>
      <Button
        title={mission.completed ? 'COMPLETED' : 'CONTINUE'}
        disabled={mission.completed}
        onPress={() => router.push({ pathname: '/session', params: { type: 'mission' } })}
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
    borderColor: colors.cardBorder,
    gap: 10,
  },
  label: {
    color: colors.neonCyan,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  progress: {
    color: colors.textSecondary,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.cardBorder,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.neonCyan,
  },
  reward: {
    color: colors.rewardGold,
    fontWeight: '600',
    fontSize: 13,
  },
});
