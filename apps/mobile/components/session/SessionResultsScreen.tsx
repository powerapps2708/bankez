import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { CelebrationBurst } from '@/components/ui/CelebrationBurst';
import { colors, radius } from '@/constants/colors';
import type { SessionResultsPayload } from '@/stores/rewardStore';

type Props = {
  results: SessionResultsPayload;
  onContinue: () => void;
  onMyWorld?: () => void;
};

function optionLabel(options: string[], index: number): string {
  if (index < 0 || index >= options.length) return '—';
  return `${String.fromCharCode(65 + index)}. ${options[index]}`;
}

export function SessionResultsScreen({ results, onContinue, onMyWorld }: Props) {
  const insets = useSafeAreaInsets();
  const wrong = results.total - results.correct;
  const accuracy = results.total > 0 ? Math.round((results.correct / results.total) * 100) : 0;
  const isExam = results.sessionType === 'exam';
  const isPerfect = results.perfectScore || (results.total > 0 && results.correct === results.total);
  const celebrate = !isExam && accuracy >= 80;

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          onPress={onContinue}
          hitSlop={12}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.topTitle}>{isExam ? 'Results' : 'Session complete'}</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.kicker}>{isExam ? 'Exam complete' : 'Session complete'}</Text>
          <Text style={styles.title}>{results.title}</Text>

          <CelebrationBurst
            active={celebrate}
            tint={isPerfect ? colors.rewardGold : colors.brandBlue}
            sparkleCount={isPerfect ? 16 : 10}
          >
            <Text style={styles.score}>{isExam ? results.correct : `${accuracy}%`}</Text>
          </CelebrationBurst>

          <Text style={styles.scoreSub}>
            {results.correct} of {results.total} correct
          </Text>

          {isPerfect && !isExam ? (
            <View style={styles.perfectBadge}>
              <Text style={styles.perfectBadgeText}>Perfect score · bonus coins added</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.successGreen }]}>{results.correct}</Text>
            <Text style={styles.statLabel}>Correct</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.errorSoft }]}>{wrong}</Text>
            <Text style={styles.statLabel}>Wrong</Text>
          </View>
          {!isExam ? (
            <View style={styles.statPill}>
              <Text style={styles.statNum}>{results.coinsEarned}</Text>
              <Text style={styles.statLabel}>Coins</Text>
            </View>
          ) : null}
        </View>

        {!isExam ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Rewards</Text>
            <View style={styles.rewardRow}>
              <Text style={styles.rewardKey}>Coins</Text>
              <Text style={styles.rewardVal}>+{results.coinsEarned}</Text>
            </View>
            <View style={styles.rewardRow}>
              <Text style={styles.rewardKey}>XP</Text>
              <Text style={styles.rewardVal}>+{results.xpEarned}</Text>
            </View>
            {results.maxCombo && results.maxCombo > 2 ? (
              <View style={styles.rewardRow}>
                <Text style={styles.rewardKey}>Max combo</Text>
                <Text style={styles.rewardVal}>{results.maxCombo}</Text>
              </View>
            ) : null}
            {results.streak ? (
              <View style={styles.rewardRow}>
                <Text style={styles.rewardKey}>Streak</Text>
                <Text style={styles.rewardVal}>{results.streak} days</Text>
              </View>
            ) : null}
            {results.bonusLines.map((line) => (
              <View key={line.label} style={styles.rewardRow}>
                <Text style={styles.rewardKey}>{line.label}</Text>
                <Text style={styles.rewardVal}>
                  +{line.coins} coins · +{line.xp} XP
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {isExam && results.sectionScores ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Section scores</Text>
            {Object.entries(results.sectionScores).map(([subject, s]) => (
              <View key={subject} style={styles.rewardRow}>
                <Text style={styles.rewardKey}>{subject}</Text>
                <Text style={styles.rewardVal}>
                  {s.correct}/{s.total} · {s.score.toFixed(1)} pts
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.reviewLabel}>Answer review</Text>
        {results.items.map((item, i) => (
          <View key={item.questionId} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewIndex}>Question {i + 1}</Text>
              <Text style={item.isCorrect ? styles.tagOk : styles.tagBad}>
                {item.isCorrect ? 'Correct' : 'Wrong'}
              </Text>
            </View>
            <Text style={styles.questionText}>{item.questionText}</Text>
            <Text style={styles.answerLine}>
              Your answer: {optionLabel(item.options, item.selectedOption)}
            </Text>
            {!item.isCorrect ? (
              <Text style={styles.correctLine}>
                Correct: {optionLabel(item.options, item.correctAnswer)}
              </Text>
            ) : null}
            {item.explanation ? <Text style={styles.explanation}>{item.explanation}</Text> : null}
            {item.solution ? <Text style={styles.explanation}>{item.solution}</Text> : null}
          </View>
        ))}

        <View style={styles.actions}>
          {!isExam && onMyWorld && results.coinsEarned > 0 ? (
            <>
              <Button title="Go to My World" variant="primary" onPress={onMyWorld} />
              <Button title="Back to home" variant="secondary" onPress={onContinue} />
            </>
          ) : (
            <Button title={isExam ? 'Back to tests' : 'Back to home'} onPress={onContinue} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingBottom: 6,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  content: { paddingHorizontal: 14, gap: 10 },
  hero: { alignItems: 'center', gap: 2, paddingVertical: 4 },
  kicker: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  score: { color: colors.textPrimary, fontSize: 46, fontWeight: '700' },
  scoreSub: { color: colors.textMuted, fontSize: 13 },
  perfectBadge: {
    marginTop: 8,
    backgroundColor: colors.goldTint,
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  perfectBadgeText: { color: colors.rewardGold, fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statPill: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 2,
  },
  statNum: { color: colors.textPrimary, fontSize: 20, fontWeight: '600' },
  statLabel: { color: colors.textMuted, fontSize: 11 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 8,
  },
  cardLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  rewardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rewardKey: { color: colors.textSecondary, fontSize: 14, flex: 1, textTransform: 'capitalize' },
  rewardVal: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  reviewLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  reviewCard: {
    borderRadius: radius.lg,
    padding: 14,
    gap: 6,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewIndex: { color: colors.textMuted, fontSize: 12 },
  tagOk: { color: colors.successGreen, fontWeight: '600', fontSize: 12 },
  tagBad: { color: colors.errorSoft, fontWeight: '600', fontSize: 12 },
  questionText: { color: colors.textPrimary, fontSize: 14, lineHeight: 20 },
  answerLine: { color: colors.textSecondary, fontSize: 13 },
  correctLine: { color: colors.successGreen, fontSize: 13, fontWeight: '500' },
  explanation: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  actions: { gap: 8, marginTop: 8 },
});
