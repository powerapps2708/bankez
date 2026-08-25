import { router, Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { GameEntryRewardOverlay } from '@/components/rewards/GameEntryRewardOverlay';
import { colors } from '@/constants/colors';
import { completeOnboarding } from '@/services/authService';
import { fetchHome } from '@/services/homeService';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';
import type { Subject } from '@/types';

const EXAMS = ['IBPS PO', 'IBPS Clerk', 'SBI PO', 'SBI Clerk', 'RBI Grade B', 'Other'];
const SUBJECTS: { id: Subject; label: string }[] = [
  { id: 'maths', label: 'Maths' },
  { id: 'english', label: 'English' },
  { id: 'reasoning', label: 'Reasoning' },
];

export default function OnboardingScreen() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const setPlayerSnapshot = useRewardStore((s) => s.setPlayerSnapshot);

  const [step, setStep] = useState(1);
  const [targetExam, setTargetExam] = useState('IBPS PO');
  const [focusSubjects, setFocusSubjects] = useState<Subject[]>(['maths']);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entryReward, setEntryReward] = useState<{ coins: number; xp: number } | null>(null);

  if (!token) return <Redirect href="/(auth)/login" />;

  function toggleSubject(subject: Subject) {
    setFocusSubjects((prev) => {
      if (prev.includes(subject)) {
        if (prev.length === 1) return prev;
        return prev.filter((s) => s !== subject);
      }
      return [...prev, subject];
    });
  }

  async function finish() {
    if (!token || displayName.trim().length < 2 || focusSubjects.length === 0) {
      setError('Complete all fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const homeBefore = await fetchHome(token).catch(() => null);
      if (homeBefore) setPlayerSnapshot(homeBefore.player);

      const updated = await completeOnboarding(token, {
        displayName: displayName.trim(),
        targetExam,
        focusSubjects,
        character: {
          faceId: 'face-01',
          hairId: 'hair-01',
          outfitId: 'outfit-starter',
        },
      });
      setUser({ ...updated, onboardingComplete: true });

      if (updated.entryReward) {
        setEntryReward({ coins: updated.entryReward.coins, xp: updated.entryReward.xp });
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Onboarding failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.step}>STEP {step} / 3</Text>

        {step === 1 ? (
          <>
            <Text style={styles.title}>Target Exam</Text>
            <View style={styles.chips}>
              {EXAMS.map((exam) => (
                <Button
                  key={exam}
                  title={exam}
                  variant={targetExam === exam ? 'primary' : 'secondary'}
                  onPress={() => setTargetExam(exam)}
                />
              ))}
            </View>
            <Button title="NEXT" onPress={() => setStep(2)} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={styles.title}>Subject Focus</Text>
            <Text style={styles.sub}>We&apos;ll map your journey through these worlds.</Text>
            <View style={styles.chips}>
              {SUBJECTS.map((s) => (
                <Button
                  key={s.id}
                  title={s.label}
                  variant={focusSubjects.includes(s.id) ? 'primary' : 'secondary'}
                  onPress={() => toggleSubject(s.id)}
                />
              ))}
            </View>
            <Button title="NEXT" onPress={() => setStep(3)} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={styles.title}>Create Your Character</Text>
            <View style={styles.avatarPreview}>
              <Text style={styles.avatarEmoji}>🧑‍🎓</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Display name"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button
              title={loading ? '...' : 'ENTER YOUR WORLD'}
              onPress={() => void finish()}
              disabled={loading}
            />
          </>
        ) : null}
      </ScrollView>

      <GameEntryRewardOverlay
        visible={entryReward !== null}
        coins={entryReward?.coins ?? 0}
        xp={entryReward?.xp ?? 0}
        onContinue={() => router.replace('/(tabs)')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 56, gap: 16 },
  step: { color: colors.neonCyan, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900' },
  sub: { color: colors.textSecondary },
  chips: { gap: 8 },
  avatarPreview: {
    height: 120,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  avatarEmoji: { fontSize: 48 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    padding: 14,
    fontSize: 16,
  },
  error: { color: colors.errorSoft, fontWeight: '600' },
});
