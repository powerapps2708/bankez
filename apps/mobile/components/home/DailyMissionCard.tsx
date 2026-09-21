import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';
import type { MissionSummary } from '@/types';

type Props = {
  mission: MissionSummary;
  compact?: boolean;
};

export function DailyMissionCard({ mission, compact }: Props) {
  const pct = Math.min(100, (mission.progress / Math.max(mission.total, 1)) * 100);

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <Text style={styles.label}>Today&apos;s focus</Text>
      <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={compact ? 2 : 3}>
        {mission.title}
      </Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.progress}>
        {mission.completed
          ? 'Done'
          : `${mission.progress}/${mission.total}`}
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
          {mission.completed ? 'Done' : 'Continue'}
        </Text>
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
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  titleCompact: { fontSize: 14, lineHeight: 18 },
  track: {
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
    marginTop: 2,
  },
  fill: { height: '100%', backgroundColor: colors.brandBlue },
  progress: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  cta: {
    marginTop: 2,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  ctaDone: { backgroundColor: colors.surface },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  ctaLabelDone: { color: colors.textMuted },
});
