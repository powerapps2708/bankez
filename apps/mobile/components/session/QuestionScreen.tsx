import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
import type { Question, SessionType } from '@/types';

type Props = {
  question: Question;
  index: number;
  total: number;
  sessionType: SessionType;
  combo?: number;
  comboLabel?: string | null;
  feedback?: {
    isCorrect: boolean;
    correctAnswer: number;
    explanation?: string | null;
    coinsEarned: number;
    comboLabel?: string | null;
  } | null;
  timerSeconds?: number | null;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  onSelect: (option: number) => void;
  onNext: () => void;
};

export function QuestionScreen({
  question,
  index,
  total,
  sessionType,
  combo,
  comboLabel,
  feedback,
  timerSeconds,
  bookmarked,
  onToggleBookmark,
  onSelect,
  onNext,
}: Props) {
  const showCombo = sessionType === 'mission' || sessionType === 'quest' || sessionType === 'game';
  const examMode = sessionType === 'exam';
  const bg = examMode ? colors.surfaceLight : colors.background;
  const textColor = examMode ? '#111827' : colors.textPrimary;

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <View style={styles.header}>
        <Text style={[styles.progress, { color: examMode ? '#6B7280' : colors.textSecondary }]}>
          {index + 1} / {total}
        </Text>
        {!examMode && onToggleBookmark ? (
          <Pressable onPress={onToggleBookmark} hitSlop={8} style={styles.bookmarkBtn}>
            <Text style={styles.bookmarkIcon}>{bookmarked ? '★' : '☆'}</Text>
          </Pressable>
        ) : null}
        {examMode && timerSeconds != null ? (
          <Text style={[styles.timer, timerSeconds < 60 && styles.timerUrgent]}>
            ⏱ {formatTime(timerSeconds)}
          </Text>
        ) : null}
        {showCombo && comboLabel ? (
          <Text style={styles.combo}>{comboLabel} · {combo ?? 0}</Text>
        ) : null}
      </View>

      <Text style={[styles.question, { color: textColor }]}>{question.questionText}</Text>

      {question.pyqSource ? (
        <View style={styles.pyqBadge}>
          <Text style={styles.pyqBadgeLabel}>Previous Year Question</Text>
          <Text style={styles.pyqBadgeSource}>{question.pyqSource}</Text>
        </View>
      ) : null}

      {question.questionKind === 'demo' ? (
        <View style={styles.demoBadge}>
          <Text style={styles.demoBadgeLabel}>Practice Question</Text>
          <Text style={styles.demoBadgeSub}>Demo format — not an actual exam paper item</Text>
        </View>
      ) : null}

      {question.questionKind === 'practice' && !question.pyqSource ? (
        <View style={styles.practiceBadge}>
          <Text style={styles.practiceBadgeLabel}>Practice Question</Text>
        </View>
      ) : null}

      <View style={styles.options}>
        {question.options.map((option, i) => {
          const selected = feedback !== null && feedback !== undefined;
          const isCorrectOption = feedback?.correctAnswer === i;
          const isWrongSelection = feedback && !feedback.isCorrect && feedback.correctAnswer !== i;

          return (
            <Pressable
              key={i}
              disabled={Boolean(feedback)}
              onPress={() => onSelect(i)}
              style={[
                styles.option,
                examMode && styles.optionExam,
                feedback && isCorrectOption && styles.optionCorrect,
                feedback && isWrongSelection && styles.optionWrong,
              ]}
            >
              <Text style={[styles.optionText, examMode && { color: '#111827' }]}>
                {String.fromCharCode(65 + i)}. {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {feedback ? (
        <View style={styles.feedback}>
          <Text style={feedback.isCorrect ? styles.correct : styles.wrong}>
            {feedback.isCorrect ? 'Correct!' : 'Not quite'}
          </Text>
          {feedback.explanation ? (
            <Text style={styles.explanation}>{feedback.explanation}</Text>
          ) : null}
          {!examMode && feedback.coinsEarned > 0 ? (
            <Text style={styles.reward}>+{feedback.coinsEarned} 🪙</Text>
          ) : null}
          <Pressable style={styles.nextBtn} onPress={onNext}>
            <Text style={styles.nextLabel}>{index + 1 >= total ? 'FINISH' : 'NEXT'}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 56,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progress: {
    fontWeight: '700',
    fontSize: 14,
  },
  combo: {
    color: colors.rewardGold,
    fontWeight: '800',
  },
  bookmarkBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  bookmarkIcon: {
    color: colors.rewardGold,
    fontSize: 22,
    fontWeight: '800',
  },
  timer: {
    color: '#374151',
    fontWeight: '800',
    fontSize: 16,
  },
  timerUrgent: {
    color: colors.errorSoft,
  },
  question: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  pyqBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.25)',
    gap: 2,
  },
  pyqBadgeLabel: {
    color: colors.brandBlue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  pyqBadgeSource: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  demoBadge: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    gap: 2,
  },
  demoBadgeLabel: {
    color: colors.rewardGold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  demoBadgeSub: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  practiceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  practiceBadgeLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  options: {
    gap: 10,
  },
  option: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  optionExam: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  optionCorrect: {
    borderColor: colors.successGreen,
    backgroundColor: 'rgba(0,200,150,0.15)',
  },
  optionWrong: {
    borderColor: colors.errorSoft,
  },
  optionText: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 15,
  },
  feedback: {
    gap: 8,
    marginTop: 'auto',
  },
  correct: {
    color: colors.successGreen,
    fontWeight: '800',
    fontSize: 18,
  },
  wrong: {
    color: colors.errorSoft,
    fontWeight: '800',
    fontSize: 18,
  },
  explanation: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  reward: {
    color: colors.rewardGold,
    fontWeight: '700',
  },
  nextBtn: {
    backgroundColor: colors.brandBlue,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  nextLabel: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
});
