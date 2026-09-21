import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPlayerBar } from '@/components/home/AnimatedPlayerBar';
import { BellwaterIslandCard } from '@/components/home/BellwaterIslandCard';
import { DailyMissionCard } from '@/components/home/DailyMissionCard';
import { QuickPlayRow } from '@/components/home/QuickPlayRow';
import { ShortcutList } from '@/components/home/ShortcutList';
import { SkillPromptCard } from '@/components/home/SkillPromptCard';
import { PlayfulBackdrop } from '@/components/ui/PlayfulBackdrop';
import { colors, elevation, radius, space } from '@/constants/colors';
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
  const skill = data?.skillsToLevelUp?.[0];

  return (
    <View style={styles.container}>
      <PlayfulBackdrop variant="home" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            tintColor={colors.brandBlue}
            onRefresh={() => void refetch()}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.hello}>
              {greeting()}, <Text style={styles.helloName}>{name}</Text>
            </Text>
            <Text style={styles.tagline}>Ready for today&apos;s climb?</Text>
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
            <Text style={styles.state}>Could not load home. Pull to retry.</Text>
          </View>
        ) : (
          <>
            <AnimatedPlayerBar displayName={name} player={data.player} animateFrom={animateFrom} />

            <View style={styles.focusRow}>
              <DailyMissionCard mission={data.dailyMission} compact />
              {skill ? (
                <SkillPromptCard skill={skill} compact />
              ) : (
                <View style={styles.skillEmpty}>
                  <Text style={styles.skillEmptyLabel}>Boost this skill</Text>
                  <Text style={styles.skillEmptyTitle}>All clear</Text>
                  <Text style={styles.skillEmptyHint}>Practice a topic to unlock a boost tip</Text>
                </View>
              )}
            </View>

            <BellwaterIslandCard />

            <QuickPlayRow onSpun={() => void refetch()} />

            <Text style={styles.section}>Shortcuts</Text>
            <ShortcutList />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerText: { flex: 1, paddingRight: space.md, gap: 2 },
  hello: { color: colors.textPrimary, fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  helloName: { color: colors.brandBlue },
  tagline: { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  profileBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.soft,
  },
  pressed: { opacity: 0.85 },
  profileInitial: { color: colors.brandBlue, fontWeight: '800', fontSize: 16 },
  state: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
  errorCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.lg,
    ...elevation.soft,
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space.md,
  },
  skillEmpty: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.md,
    gap: 6,
    ...elevation.soft,
  },
  skillEmptyLabel: {
    color: colors.nodeOrange,
    fontSize: 11,
    fontWeight: '700',
  },
  skillEmptyTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '800' },
  skillEmptyHint: { color: colors.textMuted, fontSize: 11, lineHeight: 15 },
  section: {
    marginTop: 4,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
