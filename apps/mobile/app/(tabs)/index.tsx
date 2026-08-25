import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AnimatedPlayerBar } from '@/components/home/AnimatedPlayerBar';
import { ActiveQuestCard } from '@/components/home/ActiveQuestCard';
import { DailyMissionCard } from '@/components/home/DailyMissionCard';
import { QuickStartRow } from '@/components/home/QuickStartRow';
import { SpinWheelCard } from '@/components/home/SpinWheelCard';
import { SeeMyWorldButton } from '@/components/home/SeeMyWorldButton';
import { SkillPromptCard } from '@/components/home/SkillPromptCard';
import { colors, gradients } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { useHome } from '@/hooks/useHome';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';
import type { PlayerSummary } from '@/types';

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const consumeSnapshot = useRewardStore((s) => s.consumeSnapshot);
  const { data, isLoading, isError, refetch, isRefetching } = useHome();
  const [animateFrom, setAnimateFrom] = useState<PlayerSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      const snap = consumeSnapshot();
      if (snap) setAnimateFrom(snap);
      void refetch();
    }, [consumeSnapshot, refetch]),
  );

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            tintColor={colors.neonCyan}
            onRefresh={() => void refetch()}
          />
        }
      >
        <SeeMyWorldButton />

        {isLoading ? (
          <Text style={styles.state}>Loading...</Text>
        ) : isError || !data ? (
          <Text style={styles.state}>Could not load home. Pull to retry.</Text>
        ) : (
          <>
            <AnimatedPlayerBar
              displayName={user?.displayName ?? 'Player'}
              player={data.player}
              animateFrom={animateFrom}
            />
            <SpinWheelCard onSpun={() => void refetch()} />
            <DailyMissionCard mission={data.dailyMission} />
            {data.dailyMission.completed && data.activeQuest ? (
              <ActiveQuestCard quest={data.activeQuest} />
            ) : null}
            {data.skillsToLevelUp[0] && !data.activeQuest ? (
              <SkillPromptCard skill={data.skillsToLevelUp[0]} />
            ) : null}
            <QuickStartRow />
            {FEATURES.social ? (
              <Pressable onPress={() => router.push('/friends')}>
                <Text style={styles.link}>Friends →</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => router.push('/skills')}>
              <Text style={styles.link}>View Skill Trees →</Text>
            </Pressable>
            <View style={styles.statsRow}>
              <Text style={styles.stat}>Today: {data.stats.questionsToday} Qs</Text>
              <Text style={styles.stat}>Accuracy: {data.stats.accuracy}%</Text>
            </View>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 16, paddingBottom: 32 },
  state: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '600',
  },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  stat: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  link: { color: colors.neonCyan, fontWeight: '800', textAlign: 'center', paddingVertical: 8 },
});
