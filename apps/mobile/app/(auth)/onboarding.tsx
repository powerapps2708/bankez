import { router, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { GameEntryRewardOverlay } from '@/components/rewards/GameEntryRewardOverlay';
import { colors, radius } from '@/constants/colors';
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
  const insets = useSafeAreaInsets();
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
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.step}>Step {step} of 3</Text>

        {step === 1 ? (
          <>
            <Text style={styles.title}>Which exam are you preparing for?</Text>
            <View style={styles.options}>
              {EXAMS.map((exam) => (
                <SelectRow
                  key={exam}
                  label={exam}
                  selected={targetExam === exam}
                  onPress={() => setTargetExam(exam)}
                />
              ))}
            </View>
            <Button title="Next" onPress={() => setStep(2)} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={styles.title}>Pick your focus subjects</Text>
            <Text style={styles.sub}>You can change this later.</Text>
            <View style={styles.options}>
              {SUBJECTS.map((s) => (
                <SelectRow
                  key={s.id}
                  label={s.label}
                  selected={focusSubjects.includes(s.id)}
                  onPress={() => toggleSubject(s.id)}
                />
              ))}
            </View>
            <Button title="Next" onPress={() => setStep(3)} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={styles.title}>What should we call you?</Text>
            <TextInput
              style={styles.input}
              placeholder="Display name"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button
              title={loading ? 'Setting up…' : 'Get started'}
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

function SelectRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.selectRow,
        selected && styles.selectRowActive,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.selectLabel, selected && styles.selectLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  step: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '600', lineHeight: 30 },
  sub: { color: colors.textMuted, fontSize: 13, marginTop: -6 },
  options: { gap: 8, marginVertical: 4 },
  selectRow: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  selectRowActive: { borderColor: colors.brandBlue, backgroundColor: colors.brandTint },
  pressed: { opacity: 0.85 },
  selectLabel: { color: colors.textPrimary, fontSize: 15 },
  selectLabelActive: { color: colors.brandBlue, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  error: { color: colors.errorSoft, fontSize: 13 },
});
