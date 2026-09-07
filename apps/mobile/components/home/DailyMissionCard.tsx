import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import type { MissionSummary } from '@/types';

type Props = {
  mission: MissionSummary;
};

export function DailyMissionCard({ mission }: Props) {
  const pct = Math.min(100, (mission.progress / Math.max(mission.total, 1)) * 100);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.label}>Today</Text>
        <Text style={styles.reward}>
          +{mission.rewards.coins} coins · +{mission.rewards.xp} XP
        </Text>
      </View>

      <Text style={styles.title}>{mission.title}</Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.progress}>
        {mission.progress} of {mission.total} done
      </Text>

      <Pressable
        disabled={mission.completed}
        onPress={() => router.push({ pathname: '/session', params: { type: 'mission' } })}
        style={({ pressed }) => [
          styles.cta,
          mission.completed && styles.ctaDone,
          pressed && !mission.completed && styles.pressed,
        ]}
      >
        <Text style={[styles.ctaLabel, mission.completed && styles.ctaLabelDone]}>
          {mission.completed ? 'Completed' : 'Continue'}
        </Text>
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
  fill: { height: '100%', backgroundColor: colors.brandBlue },
  progress: { color: colors.textMuted, fontSize: 12 },
  cta: {
    marginTop: 2,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  ctaDone: { backgroundColor: colors.surface },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  ctaLabelDone: { color: colors.textMuted },
});
