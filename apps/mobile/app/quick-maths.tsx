import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CelebrationBurst } from '@/components/ui/CelebrationBurst';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import {
  fetchQuickMathsStatus,
  startQuickMaths,
  submitQuickMaths,
  type QuickMathsAnswer,
  type QuickMathsResult,
  type QuickMathsRun,
  type QuickMathsStatus,
} from '@/services/arcadeService';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';

type Phase = 'intro' | 'countdown' | 'playing' | 'submitting' | 'done';

/** Shown when a streak crosses one of these, loudest last. */
const STREAK_HYPE: { at: number; label: string }[] = [
  { at: 3, label: 'Nice' },
  { at: 5, label: 'On fire' },
  { at: 10, label: 'Unstoppable' },
  { at: 15, label: 'Genius' },
  { at: 25, label: 'Legendary' },
];

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Mirrors scoreQuickMathsRun on the API so the live score matches the result. */
function pointsFor(ms: number, streak: number): number {
  const clamped = Math.max(350, Math.min(ms, 60_000));
  const speedBonus = Math.max(0, Math.min(12, Math.round((2500 - clamped) / 200)));
  const multiplier = 1 + Math.min(1, Math.floor(streak / 5) * 0.25);
  return Math.round((10 + speedBonus) * multiplier);
}

function hypeFor(streak: number): string | null {
  const hit = STREAK_HYPE.filter((h) => h.at === streak).pop();
  return hit?.label ?? null;
}

/** A "+1" that floats up off the coin counter on every correct answer. */
function FloatingCoin({ id, amount }: { id: number; amount: number }) {
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [rise, id]);

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        styles.floatCoin,
        {
          opacity: rise.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }) },
          ],
        },
      ]}
    >
      +{amount}
    </Animated.Text>
  );
}

export default function QuickMathsScreen() {
  useLockedOrientation('portrait');
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const setPlayerSnapshot = useRewardStore((s) => s.setPlayerSnapshot);

  const [phase, setPhase] = useState<Phase>('intro');
  const [status, setStatus] = useState<QuickMathsStatus | null>(null);
  const [run, setRun] = useState<QuickMathsRun | null>(null);
  const [result, setResult] = useState<QuickMathsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hype, setHype] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [countdown, setCountdown] = useState(3);
  const [flash, setFlash] = useState<{ option: number; correct: boolean } | null>(null);
  const [floats, setFloats] = useState<{ id: number; amount: number }[]>([]);

  const answersRef = useRef<QuickMathsAnswer[]>([]);
  const questionStartRef = useRef(0);
  const streakRef = useRef(0);
  const submittedRef = useRef(false);
  const floatIdRef = useRef(0);
  const barWidth = useRef(new Animated.Value(1)).current;
  const popScale = useRef(new Animated.Value(1)).current;
  const hypeScale = useRef(new Animated.Value(0)).current;

  const coinsPerCorrect = run?.coinsPerCorrect ?? status?.coinsPerCorrect ?? 1;

  useEffect(() => {
    if (!token) return;
    void fetchQuickMathsStatus(token)
      .then(setStatus)
      .catch(() => setStatus(null));
  }, [token]);

  const finish = useCallback(async () => {
    if (!token || !run || submittedRef.current) return;
    submittedRef.current = true;
    setPhase('submitting');

    try {
      const outcome = await submitQuickMaths(token, run.runId, answersRef.current, randomUuid());
      setResult(outcome);
      setPlayerSnapshot(outcome.player);
      setPhase('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your run');
      setPhase('done');
    }
  }, [token, run, setPlayerSnapshot]);

  // Pre-game 3-2-1 so the first question isn't wasted on reaction time.
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdown <= 0) {
      questionStartRef.current = Date.now();
      setPhase('playing');
      Animated.timing(barWidth, {
        toValue: 0,
        duration: (run?.durationSeconds ?? 60) * 1000,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
      return;
    }
    const id = setTimeout(() => setCountdown((c) => c - 1), 700);
    return () => clearTimeout(id);
  }, [phase, countdown, run, barWidth]);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (secondsLeft <= 0) {
      void finish();
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, secondsLeft, finish]);

  // Pop the streak banner in, then clear it.
  useEffect(() => {
    if (!hype) return;
    hypeScale.setValue(0);
    Animated.spring(hypeScale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    const id = setTimeout(() => setHype(null), 1100);
    return () => clearTimeout(id);
  }, [hype, hypeScale]);

  async function begin() {
    if (!token || busy) return;
    setBusy(true);
    setError(null);

    try {
      const fresh = await startQuickMaths(token);
      answersRef.current = [];
      streakRef.current = 0;
      submittedRef.current = false;
      barWidth.setValue(1);
      setRun(fresh);
      setResult(null);
      setIndex(0);
      setScore(0);
      setCoins(0);
      setStreak(0);
      setHype(null);
      setFloats([]);
      setFlash(null);
      setSecondsLeft(fresh.durationSeconds);
      setCountdown(3);
      setPhase('countdown');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the game');
    } finally {
      setBusy(false);
    }
  }

  function answer(option: number) {
    if (phase !== 'playing' || flash || !run) return;

    const question = run.questions[index];
    const ms = Date.now() - questionStartRef.current;
    const correct = option === question.answerIndex;

    answersRef.current.push({ index, selected: option, ms: Math.round(ms) });

    if (correct) {
      streakRef.current += 1;
      setScore((s) => s + pointsFor(ms, streakRef.current));
      setCoins((c) => c + coinsPerCorrect);
      setStreak(streakRef.current);

      const id = floatIdRef.current++;
      setFloats((f) => [...f.slice(-3), { id, amount: coinsPerCorrect }]);
      setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 850);

      const label = hypeFor(streakRef.current);
      if (label) setHype(label);

      Vibration.vibrate(10);
      popScale.setValue(0.85);
      Animated.spring(popScale, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
    } else {
      streakRef.current = 0;
      setStreak(0);
      Vibration.vibrate(35);
    }

    setFlash({ option, correct });

    setTimeout(
      () => {
        setFlash(null);
        const next = index + 1;
        if (next >= run.questions.length) {
          void finish();
          return;
        }
        questionStartRef.current = Date.now();
        setIndex(next);
      },
      correct ? 130 : 380,
    );
  }

  if (phase === 'playing' || phase === 'countdown') {
    const question = run?.questions[index];
    const multiplier = 1 + Math.min(1, Math.floor(streak / 5) * 0.25);

    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.hud}>
          <View style={styles.hudSide}>
            <Text style={styles.hudValue}>{score}</Text>
            <Text style={styles.hudLabel}>Score</Text>
          </View>

          <Text style={[styles.clock, secondsLeft <= 10 && styles.clockUrgent]}>{secondsLeft}</Text>

          <View style={[styles.hudSide, styles.hudRight]}>
            <View style={styles.coinRow}>
              <Ionicons name="cash" size={13} color={colors.rewardGold} />
              <Text style={[styles.hudValue, styles.hudCoin]}>{coins}</Text>
            </View>
            <Text style={styles.hudLabel}>Coins</Text>
            {floats.map((f) => (
              <FloatingCoin key={f.id} id={f.id} amount={f.amount} />
            ))}
          </View>
        </View>

        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              secondsLeft <= 10 && styles.fillUrgent,
              {
                width: barWidth.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>

        {phase === 'countdown' ? (
          <View style={styles.center}>
            <Text style={styles.countdown}>{countdown > 0 ? countdown : 'Go'}</Text>
            <Text style={styles.countdownHint}>Answer as many as you can</Text>
          </View>
        ) : question ? (
          <>
            <View style={styles.promptArea}>
              {hype ? (
                <Animated.View style={[styles.hype, { transform: [{ scale: hypeScale }] }]}>
                  <Text style={styles.hypeText}>{hype}</Text>
                </Animated.View>
              ) : (
                <View style={styles.hypeSpacer} />
              )}

              <Animated.View style={{ transform: [{ scale: popScale }] }}>
                <LinearGradient
                  colors={streak >= 5 ? ['#FFF8EC', '#FFFFFF'] : ['#F3F7FF', '#FFFFFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={[styles.promptCard, streak >= 5 && styles.promptCardHot]}
                >
                  <Text style={styles.prompt}>{question.prompt}</Text>
                </LinearGradient>
              </Animated.View>

              <View style={styles.streakRow}>
                {streak > 0 ? (
                  <Text style={[styles.streakText, streak >= 5 && styles.streakTextHot]}>
                    {streak} in a row
                    {multiplier > 1 ? `  ·  ×${multiplier.toFixed(2)}` : ''}
                  </Text>
                ) : (
                  <Text style={styles.streakHint}>5 in a row starts your multiplier</Text>
                )}
              </View>
            </View>

            <View style={[styles.grid, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
              {question.options.map((option, i) => {
                const isFlashed = flash?.option === i;
                const revealCorrect = flash && !flash.correct && i === question.answerIndex;

                return (
                  <Pressable
                    key={i}
                    onPress={() => answer(i)}
                    style={({ pressed }) => [
                      styles.choice,
                      pressed && styles.choicePressed,
                      isFlashed && (flash.correct ? styles.choiceRight : styles.choiceWrong),
                      revealCorrect && styles.choiceRight,
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        (isFlashed || revealCorrect) && styles.choiceTextOn,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </View>
    );
  }

  if (phase === 'submitting') {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brandBlue} size="large" />
          <Text style={styles.muted}>Counting it up…</Text>
        </View>
      </View>
    );
  }

  const best = result?.bestScore ?? status?.bestScore ?? 0;
  const earnedToday = status?.coinsEarnedToday ?? 0;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Quick Maths" />

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {phase === 'done' && result ? (
          <View style={styles.resultCard}>
            <CelebrationBurst
              active={result.isNewBest}
              size={170}
              sparkleCount={14}
              tint={colors.rewardGold}
            >
              <View style={styles.resultScoreWrap}>
                <Text style={styles.resultScore}>{result.score}</Text>
                <Text style={styles.resultLabel}>points</Text>
              </View>
            </CelebrationBurst>

            {result.isNewBest ? <Text style={styles.newBest}>New personal best</Text> : null}

            <View style={styles.resultStats}>
              <Stat value={`${result.correct}`} label="Correct" />
              <Stat value={`${result.wrong}`} label="Wrong" />
              <Stat value={`${result.bestStreak}`} label="Best streak" />
              <Stat
                value={result.fastestMs ? `${(result.fastestMs / 1000).toFixed(1)}s` : '—'}
                label="Fastest"
              />
            </View>

            <View style={styles.coinBanner}>
              <Ionicons name="cash" size={17} color={colors.rewardGold} />
              <Text style={styles.coinBannerText}>+{result.coinsEarned} coins earned</Text>
            </View>
          </View>
        ) : (
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Ionicons name="flash" size={22} color={colors.brandBlue} />
            </View>
            <Text style={styles.introTitle}>60 seconds of mental maths</Text>
            <Text style={styles.introBody}>
              Quick sums, no tricky stuff. Tap the right answer as fast as you can — every correct
              answer pays {coinsPerCorrect} coin{coinsPerCorrect === 1 ? '' : 's'}, and 5 in a row
              starts a multiplier that runs up to ×2.
            </Text>
            <Text style={styles.introFootnote}>Play as many rounds as you like.</Text>
          </View>
        )}

        <View style={styles.metaRow}>
          <View style={styles.metaCard}>
            <Text style={styles.metaValue}>{best}</Text>
            <Text style={styles.metaLabel}>Best score</Text>
          </View>
          <View style={styles.metaCard}>
            <Text style={styles.metaValue}>{earnedToday}</Text>
            <Text style={styles.metaLabel}>Coins earned today</Text>
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          disabled={busy}
          onPress={() => void begin()}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed, busy && styles.ctaBusy]}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.ctaLabel}>{phase === 'done' ? 'Play again' : 'Start'}</Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },

  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  hudSide: { width: 78 },
  hudRight: { alignItems: 'flex-end' },
  hudValue: { color: colors.textPrimary, fontSize: 20, fontWeight: '700' },
  hudCoin: { color: colors.rewardGold },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hudLabel: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  floatCoin: {
    position: 'absolute',
    right: 0,
    top: -4,
    color: colors.rewardGold,
    fontSize: 15,
    fontWeight: '700',
  },
  clock: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
  },
  clockUrgent: { color: colors.errorSoft },
  track: {
    height: 4,
    marginHorizontal: 16,
    backgroundColor: colors.divider,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.brandBlue },
  fillUrgent: { backgroundColor: colors.errorSoft },

  countdown: { color: colors.brandBlue, fontSize: 72, fontWeight: '200' },
  countdownHint: { color: colors.textMuted, fontSize: 14 },

  promptArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  hype: {
    backgroundColor: colors.rewardGold,
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 14,
  },
  hypeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  hypeSpacer: { height: 26 },
  promptCard: {
    paddingVertical: 26,
    paddingHorizontal: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  promptCardHot: { borderColor: colors.goldTint },
  prompt: { color: colors.textPrimary, fontSize: 44, fontWeight: '300', letterSpacing: 1 },
  streakRow: { height: 18, justifyContent: 'center' },
  streakText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  streakTextHot: { color: colors.rewardGold },
  streakHint: { color: colors.textMuted, fontSize: 12 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 14 },
  choice: {
    width: '47.6%',
    flexGrow: 1,
    paddingVertical: 22,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choicePressed: { backgroundColor: colors.surface },
  choiceRight: { backgroundColor: colors.successGreen, borderColor: colors.successGreen },
  choiceWrong: { backgroundColor: colors.errorSoft, borderColor: colors.errorSoft },
  choiceText: { color: colors.textPrimary, fontSize: 26, fontWeight: '500' },
  choiceTextOn: { color: '#FFFFFF' },

  body: { paddingHorizontal: 14, paddingTop: 8, gap: 10 },
  introCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    gap: 8,
  },
  introIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '600' },
  introBody: { color: colors.textSecondary, fontSize: 14, lineHeight: 21 },
  introFootnote: { color: colors.textMuted, fontSize: 13 },

  resultCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 18,
    alignItems: 'center',
  },
  resultScoreWrap: { alignItems: 'center' },
  resultScore: { color: colors.textPrimary, fontSize: 52, fontWeight: '300' },
  resultLabel: { color: colors.textMuted, fontSize: 13, marginTop: -4 },
  newBest: {
    color: colors.rewardGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  resultStats: {
    flexDirection: 'row',
    marginTop: 14,
    marginBottom: 14,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  stat: { alignItems: 'center', flex: 1, gap: 2 },
  statValue: { color: colors.textPrimary, fontSize: 17, fontWeight: '600' },
  statLabel: { color: colors.textMuted, fontSize: 11 },
  coinBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.goldTint,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  coinBannerText: { color: colors.rewardGold, fontSize: 15, fontWeight: '700' },

  metaRow: { flexDirection: 'row', gap: 10 },
  metaCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 2,
  },
  metaValue: { color: colors.textPrimary, fontSize: 20, fontWeight: '600' },
  metaLabel: { color: colors.textMuted, fontSize: 12 },

  error: { color: colors.errorSoft, fontSize: 13, textAlign: 'center' },
  cta: {
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaBusy: { opacity: 0.7 },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
