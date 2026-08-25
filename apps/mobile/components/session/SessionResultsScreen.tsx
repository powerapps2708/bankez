import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PerfectScoreCelebration } from '@/components/session/PerfectScoreCelebration';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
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
  const wrong = results.total - results.correct;
  const accuracy = results.total > 0 ? Math.round((results.correct / results.total) * 100) : 0;
  const isMission = results.sessionType === 'mission';
  const isQuest = results.sessionType === 'quest';
  const isGame = results.sessionType === 'game';
  const isChallenge = results.sessionType === 'challenge';
  const isArena = results.sessionType === 'arena';
  const isExam = results.sessionType === 'exam';
  const isPerfect = results.perfectScore || (results.total > 0 && results.correct === results.total);

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <PerfectScoreCelebration active={isPerfect && !isExam} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.badge}>
            {isPerfect && !isExam
              ? '🌟 PERFECT SCORE'
              : isExam
              ? 'EXAM COMPLETE'
              : isArena
                ? '⚔️ ARENA COMPLETE'
                : isChallenge
                  ? '🏆 CHALLENGE COMPLETE'
                : isGame
                  ? '✓ LEVEL COMPLETE'
                  : isMission
                    ? '✓ MISSION COMPLETE'
                    : isQuest
                      ? '✓ QUEST COMPLETE'
                      : 'SESSION COMPLETE'}
          </Text>
          <Text style={styles.title}>{results.title}</Text>
          <View style={[styles.scoreRing, isPerfect && !isExam && styles.scoreRingPerfect]}>
            <Text style={styles.scoreNum}>
              {isExam ? results.correct : `${accuracy}%`}
            </Text>
            <Text style={styles.scoreSub}>
              {isExam ? `${results.correct}/${results.total} correct` : `${results.correct}/${results.total} correct`}
            </Text>
            {isPerfect && !isExam ? (
              <Text style={styles.perfectLine}>Every answer correct — bonus coins unlocked!</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statPill, styles.statOk]}>
            <Text style={styles.statNum}>{results.correct}</Text>
            <Text style={styles.statLabel}>CORRECT</Text>
          </View>
          <View style={[styles.statPill, styles.statBad]}>
            <Text style={styles.statNum}>{wrong}</Text>
            <Text style={styles.statLabel}>WRONG</Text>
          </View>
          {!isExam ? (
            <View style={[styles.statPill, styles.statGold]}>
              <Text style={styles.statNum}>{results.coinsEarned}</Text>
              <Text style={styles.statLabel}>COINS</Text>
            </View>
          ) : null}
        </View>

        {!isExam ? (
          <View style={styles.rewardsCard}>
            <Text style={styles.rewardsLabel}>REWARDS EARNED</Text>
            <Text style={styles.coinsBig}>+{results.coinsEarned} 🪙</Text>
            <Text style={styles.xpLine}>+{results.xpEarned} XP</Text>
            {results.maxCombo && results.maxCombo > 2 ? (
              <Text style={styles.combo}>🔥 Max combo: {results.maxCombo}</Text>
            ) : null}
            {results.streak ? (
              <Text style={styles.streak}>🔥 Streak: {results.streak} days</Text>
            ) : null}
            {results.bonusLines.map((line) => (
              <View key={line.label} style={styles.bonusRow}>
                <Text style={styles.bonusLabel}>{line.label}</Text>
                <Text style={styles.bonusValue}>+{line.coins} 🪙 · +{line.xp} XP</Text>
              </View>
            ))}
          </View>
        ) : null}

        {isExam && results.sectionScores ? (
          <View style={styles.sectionCard}>
            <Text style={styles.reviewLabel}>SECTION SCORES</Text>
            {Object.entries(results.sectionScores).map(([subject, s]) => (
              <View key={subject} style={styles.sectionRow}>
                <Text style={styles.sectionName}>{subject.toUpperCase()}</Text>
                <Text style={styles.sectionScore}>
                  {s.correct}/{s.total} · {s.score.toFixed(1)} pts
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.reviewLabel}>ANSWER REVIEW — WHAT WENT RIGHT & WRONG</Text>
        {results.items.map((item, i) => (
          <View
            key={item.questionId}
            style={[styles.reviewCard, item.isCorrect ? styles.reviewCorrect : styles.reviewWrong]}
          >
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewIndex}>Q{i + 1}</Text>
              <Text style={item.isCorrect ? styles.tagOk : styles.tagBad}>
                {item.isCorrect ? '✓ CORRECT' : '✗ WRONG'}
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
            {item.explanation ? (
              <Text style={styles.explanation}>{item.explanation}</Text>
            ) : null}
            {!isExam && item.coinsEarned > 0 ? (
              <Text style={styles.itemCoins}>+{item.coinsEarned} 🪙 earned</Text>
            ) : null}
          </View>
        ))}

        {!isExam && onMyWorld && results.coinsEarned > 0 ? (
          <View style={styles.actions}>
            <Button title="GO TO MY WORLD 🌍" variant="primary" onPress={onMyWorld} />
            <Button title="CONTINUE TO HOME" variant="secondary" onPress={onContinue} />
          </View>
        ) : (
          <Button title={isExam ? 'RETURN TO WORLD' : 'CONTINUE TO HOME'} onPress={onContinue} />
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40, gap: 16 },
  hero: { alignItems: 'center', gap: 10 },
  badge: { color: colors.neonCyan, fontWeight: '800', letterSpacing: 2, fontSize: 12 },
  title: { color: colors.textPrimary, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  scoreRing: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
    borderColor: colors.rewardGold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,176,32,0.1)',
  },
  scoreRingPerfect: {
    borderWidth: 4,
    backgroundColor: 'rgba(255,176,32,0.22)',
    shadowColor: colors.rewardGold,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  scoreNum: { color: colors.rewardGold, fontSize: 36, fontWeight: '900' },
  scoreSub: { color: colors.textSecondary, fontWeight: '700', fontSize: 12 },
  perfectLine: {
    color: colors.rewardGold,
    fontWeight: '700',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 8,
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  statPill: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  statOk: { backgroundColor: 'rgba(0,200,150,0.12)', borderColor: colors.successGreen },
  statBad: { backgroundColor: 'rgba(255,71,87,0.12)', borderColor: colors.errorSoft },
  statGold: { backgroundColor: 'rgba(255,176,32,0.12)', borderColor: colors.rewardGold },
  statNum: { color: colors.textPrimary, fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginTop: 4 },
  rewardsCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.rewardGold,
    gap: 6,
    alignItems: 'center',
  },
  rewardsLabel: { color: colors.rewardGold, fontWeight: '800', letterSpacing: 1, fontSize: 11 },
  coinsBig: { color: colors.rewardGold, fontSize: 40, fontWeight: '900' },
  xpLine: { color: colors.neonCyan, fontWeight: '700', fontSize: 16 },
  combo: { color: colors.textPrimary, fontWeight: '700' },
  streak: { color: colors.textSecondary, fontWeight: '700' },
  bonusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    marginTop: 4,
  },
  bonusLabel: { color: colors.textSecondary, fontWeight: '600', flex: 1 },
  bonusValue: { color: colors.rewardGold, fontWeight: '700' },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionName: { color: colors.textSecondary, fontWeight: '800' },
  sectionScore: { color: colors.textPrimary, fontWeight: '700' },
  reviewLabel: {
    color: colors.textSecondary,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 12,
    marginTop: 8,
  },
  reviewCard: { borderRadius: 14, padding: 14, gap: 8, borderWidth: 1 },
  reviewCorrect: { backgroundColor: 'rgba(0,200,150,0.08)', borderColor: colors.successGreen },
  reviewWrong: { backgroundColor: 'rgba(255,71,87,0.08)', borderColor: colors.errorSoft },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewIndex: { color: colors.textMuted, fontWeight: '800' },
  tagOk: { color: colors.successGreen, fontWeight: '800', fontSize: 12 },
  tagBad: { color: colors.errorSoft, fontWeight: '800', fontSize: 12 },
  questionText: { color: colors.textPrimary, fontWeight: '600', lineHeight: 20 },
  answerLine: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  correctLine: { color: colors.successGreen, fontSize: 13, fontWeight: '700' },
  explanation: { color: colors.textMuted, fontSize: 13, lineHeight: 18, fontStyle: 'italic' },
  itemCoins: { color: colors.rewardGold, fontWeight: '800' },
  actions: { gap: 10, marginTop: 4 },
});
