import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPlayerBar } from '@/components/home/AnimatedPlayerBar';
import { ActiveQuestCard } from '@/components/home/ActiveQuestCard';
import { DailyMissionCard } from '@/components/home/DailyMissionCard';
import { QuickMathsCard } from '@/components/home/QuickMathsCard';
import { ShortcutList } from '@/components/home/ShortcutList';
import { SpinWheelCard } from '@/components/home/SpinWheelCard';
import { BellwaterIslandCard } from '@/components/home/BellwaterIslandCard';
import { SeeMyWorldButton } from '@/components/home/SeeMyWorldButton';
import { SkillPromptCard } from '@/components/home/SkillPromptCard';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { useHome } from '@/hooks/useHome';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';
import type { PlayerSummary } from '@/types';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  useLockedOrientation('portrait');
  const insets = useSafeAreaInsets();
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

  const name = user?.displayName ?? 'Player';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            tintColor={colors.textMuted}
            onRefresh={() => void refetch()}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.hello}>{greeting()}</Text>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityLabel="Profile"
            style={({ pressed }) => [styles.profileBtn, pressed && styles.pressed]}
          >
            <Text style={styles.profileInitial}>{name.charAt(0).toUpperCase()}</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <Text style={styles.state}>Loading…</Text>
        ) : isError || !data ? (
          <View style={styles.errorCard}>
            <Text style={styles.state}>Could not load your home. Pull down to retry.</Text>
          </View>
        ) : (
          <>
            <AnimatedPlayerBar displayName={name} player={data.player} animateFrom={animateFrom} />

            <BellwaterIslandCard />

            <SeeMyWorldButton />

            <SectionLabel hint={data.dailyMission.completed ? 'Done' : undefined}>
              Today
            </SectionLabel>

            <DailyMissionCard mission={data.dailyMission} />

            {data.dailyMission.completed && data.activeQuest ? (
              <ActiveQuestCard quest={data.activeQuest} />
            ) : null}

            {data.skillsToLevelUp[0] && !data.activeQuest ? (
              <SkillPromptCard skill={data.skillsToLevelUp[0]} />
            ) : null}

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{data.stats.questionsToday}</Text>
                <Text style={styles.statLabel}>Questions today</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{data.stats.accuracy}%</Text>
                <Text style={styles.statLabel}>Accuracy</Text>
              </View>
            </View>

            <SectionLabel>Warm up</SectionLabel>

            <QuickMathsCard />

            {FEATURES.spinWheel ? <SpinWheelCard onSpun={() => void refetch()} /> : null}

            <SectionLabel>More</SectionLabel>

            <ShortcutList />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingBottom: 24, gap: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  headerText: { flex: 1 },
  hello: { color: colors.textMuted, fontSize: 13 },
  name: { color: colors.textPrimary, fontSize: 22, fontWeight: '600', marginTop: 1 },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  profileInitial: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  state: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
  errorCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 2,
  },
  statValue: { color: colors.textPrimary, fontSize: 20, fontWeight: '600' },
  statLabel: { color: colors.textMuted, fontSize: 12 },
});
