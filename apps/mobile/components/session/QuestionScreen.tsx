import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '@/constants/colors';
import { Scratchpad } from './Scratchpad';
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
    solution?: string | null;
    coinsEarned: number;
    comboLabel?: string | null;
  } | null;
  timerSeconds?: number | null;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  onSelect: (option: number) => void;
  onNext: () => void;
  /** Hint text once bought, so it stays visible if the learner scrolls away. */
  hint?: string | null;
  hintCost?: number;
  hintPending?: boolean;
  onBuyHint?: () => void;
  /** Set when this question was added because a hint was bought on the last one. */
  isFollowUp?: boolean;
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
  hint,
  hintCost,
  hintPending,
  onBuyHint,
  isFollowUp,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [padOpen, setPadOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [question.id]);

  const showCombo = sessionType === 'mission' || sessionType === 'quest' || sessionType === 'game';
  const examMode = sessionType === 'exam';
  const progress = ((index + 1) / Math.max(total, 1)) * 100;
  const padHeight = Math.round(Math.min(340, Math.max(190, screenHeight * 0.36)));

  // Locks after the first tap: feedback arrives asynchronously, and without
  // this a second tap in that window submits the same question twice.
  function handleSelect(option: number) {
    if (feedback || selected !== null) return;
    setSelected(option);
    onSelect(option);
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.progressText}>
            {index + 1} / {total}
          </Text>

          <View style={styles.headerRight}>
            {showCombo && comboLabel ? (
              <Text style={styles.combo}>
                {comboLabel} · {combo ?? 0}
              </Text>
            ) : null}
            {examMode && timerSeconds != null ? (
              <Text style={[styles.timer, timerSeconds < 60 && styles.timerUrgent]}>
                {formatTime(timerSeconds)}
              </Text>
            ) : null}
            {!examMode && onToggleBookmark ? (
              <Pressable onPress={onToggleBookmark} hitSlop={10} style={styles.iconBtn}>
                <Ionicons
                  name={bookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={19}
                  color={bookmarked ? colors.brandBlue : colors.textMuted}
                />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress}%` }]} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.tagRow}>
          {isFollowUp ? (
            <View style={[styles.tag, styles.tagAccent]}>
              <Ionicons name="repeat" size={12} color={colors.brandBlue} />
              <Text style={[styles.tagText, styles.tagTextAccent]}>Same method, new numbers</Text>
            </View>
          ) : null}
          {question.pyqSource ? (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{question.pyqSource}</Text>
            </View>
          ) : question.questionKind === 'demo' ? (
            <View style={styles.tag}>
              <Text style={styles.tagText}>Demo question</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.question}>{question.questionText}</Text>

        {hint ? (
          <View style={styles.hintCard}>
            <View style={styles.hintHead}>
              <Ionicons name="bulb" size={15} color={colors.rewardGold} />
              <Text style={styles.hintTitle}>Solved step by step</Text>
            </View>
            {hint
              .split('\n')
              .map((step) => step.trim())
              .filter(Boolean)
              .map((step, i) => (
                <View key={i} style={styles.hintStep}>
                  <View style={styles.hintStepNum}>
                    <Text style={styles.hintStepNumText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.hintBody}>{step}</Text>
                </View>
              ))}
          </View>
        ) : null}

        <View style={styles.options}>
          {question.options.map((option, i) => {
            const isCorrectOption = Boolean(feedback) && feedback?.correctAnswer === i;
            const isWrongSelection = Boolean(feedback) && !feedback?.isCorrect && selected === i;

            return (
              <Pressable
                key={i}
                disabled={Boolean(feedback) || selected !== null}
                onPress={() => handleSelect(i)}
                style={({ pressed }) => [
                  styles.option,
                  pressed && !feedback && styles.optionPressed,
                  !feedback && selected === i && styles.optionSelected,
                  isCorrectOption && styles.optionCorrect,
                  isWrongSelection && styles.optionWrong,
                ]}
              >
                <View
                  style={[
                    styles.bullet,
                    isCorrectOption && styles.bulletCorrect,
                    isWrongSelection && styles.bulletWrong,
                  ]}
                >
                  <Text
                    style={[
                      styles.bulletText,
                      (isCorrectOption || isWrongSelection) && styles.bulletTextOn,
                    ]}
                  >
                    {String.fromCharCode(65 + i)}
                  </Text>
                </View>
                <Text style={styles.optionText}>{option}</Text>
              </Pressable>
            );
          })}
        </View>

        {onBuyHint && question.hasHint && !hint && !feedback ? (
          <Pressable
            onPress={onBuyHint}
            disabled={hintPending}
            style={({ pressed }) => [styles.hintBtn, (pressed || hintPending) && styles.pressed]}
          >
            <Ionicons name="bulb-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.hintBtnLabel}>
              {hintPending ? 'Unlocking…' : 'Stuck? Show the worked solution'}
            </Text>
            <View style={styles.hintPrice}>
              <Ionicons name="server" size={11} color={colors.rewardGold} />
              <Text style={styles.hintPriceText}>{hintCost ?? 15}</Text>
            </View>
          </Pressable>
        ) : null}

        {feedback ? (
          <View style={styles.feedback}>
            <Text style={feedback.isCorrect ? styles.correct : styles.wrong}>
              {feedback.isCorrect ? 'Correct' : 'Not quite'}
              {!examMode && feedback.coinsEarned > 0 ? `  ·  +${feedback.coinsEarned} coins` : ''}
            </Text>
            {feedback.explanation ? (
              <Text style={styles.explanation}>{feedback.explanation}</Text>
            ) : null}
            {feedback.solution ? (
              <Text style={styles.solution}>{feedback.solution}</Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {padOpen ? (
        <Scratchpad
          key={question.id}
          height={padHeight}
          bottomInset={feedback ? 0 : insets.bottom}
          onClose={() => setPadOpen(false)}
        />
      ) : (
        <Pressable
          onPress={() => setPadOpen(true)}
          accessibilityLabel="Open rough work"
          style={({ pressed }) => [
            styles.roughBar,
            !feedback && { paddingBottom: Math.max(insets.bottom, 10) + 10 },
            pressed && styles.roughBarPressed,
          ]}
        >
          <Ionicons name="create-outline" size={17} color={colors.textSecondary} />
          <Text style={styles.roughLabel}>Rough work</Text>
          <Ionicons name="chevron-up" size={16} color={colors.textMuted} />
        </Pressable>
      )}

      {feedback ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable
            style={({ pressed }) => [styles.nextBtn, pressed && styles.pressed]}
            onPress={onNext}
          >
            <Text style={styles.nextLabel}>{index + 1 >= total ? 'Finish' : 'Next'}</Text>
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
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressText: { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  combo: { color: colors.rewardGold, fontWeight: '600', fontSize: 13 },
  timer: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  timerUrgent: { color: colors.errorSoft },
  iconBtn: { padding: 2 },
  track: {
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.brandBlue },
  body: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 24, gap: 16 },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagAccent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brandTint,
    borderColor: colors.brandBlue,
  },
  tagText: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  tagTextAccent: { color: colors.brandBlue, fontWeight: '600' },
  hintCard: {
    gap: 7,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.rewardGold,
  },
  hintHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hintTitle: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  hintStep: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
  hintStepNum: {
    width: 19,
    height: 19,
    borderRadius: 10,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.rewardGold,
  },
  hintStepNumText: { color: colors.bgDeep, fontSize: 11, fontWeight: '700' },
  hintBody: { flex: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 21 },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderStyle: 'dashed',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  hintBtnLabel: { flex: 1, color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
  hintPrice: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  hintPriceText: { color: colors.rewardGold, fontSize: 13, fontWeight: '700' },
  question: { color: colors.textPrimary, fontSize: 18, fontWeight: '500', lineHeight: 26 },
  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  optionPressed: { backgroundColor: colors.surface },
  optionSelected: { borderColor: colors.brandBlue, backgroundColor: colors.brandTint },
  optionCorrect: { borderColor: colors.successGreen, backgroundColor: colors.successTint },
  optionWrong: { borderColor: colors.errorSoft, backgroundColor: colors.errorTint },
  bullet: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletCorrect: { backgroundColor: colors.successGreen },
  bulletWrong: { backgroundColor: colors.errorSoft },
  bulletText: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
  bulletTextOn: { color: '#FFFFFF' },
  optionText: { flex: 1, color: colors.textPrimary, fontSize: 15, lineHeight: 21 },
  feedback: {
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
  },
  roughBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.bgDeep,
  },
  roughBarPressed: { backgroundColor: colors.surface },
  roughLabel: { flex: 1, color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
  correct: { color: colors.successGreen, fontWeight: '600', fontSize: 15 },
  wrong: { color: colors.errorSoft, fontWeight: '600', fontSize: 15 },
  explanation: { color: colors.textSecondary, lineHeight: 20, fontSize: 14 },
  solution: { color: colors.textMuted, lineHeight: 20, fontSize: 13, marginTop: 6 },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.background,
  },
  nextBtn: {
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  nextLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
