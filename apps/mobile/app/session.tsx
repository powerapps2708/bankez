import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { QuestionScreen as QuestionUI } from '@/components/session/QuestionScreen';
import { BossHpBar } from '@/components/game/BossHpBar';
import { SurvivalShields } from '@/components/game/SurvivalShields';
import { QuestDiscoveredModal } from '@/components/ui/QuestDiscoveredModal';
import { colors } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { fetchHome } from '@/services/homeService';
import {
  buyHint,
  completeMission,
  finalizePracticeSession,
  startMissionSession,
  startPracticeSession,
  submitPracticeAnswer,
} from '@/services/practiceService';
import { startMockTest, submitMockTest } from '@/services/testsService';
import { completeQuest, startQuest } from '@/services/questService';
import { fetchBookmarkIds, toggleBookmark } from '@/services/bookmarkService';
import { completeLevel, startLevel, submitLevelAnswer } from '@/services/worldsService';
import { playChallenge, submitChallenge } from '@/services/competeService';
import { playArenaSession, submitArenaSession } from '@/services/arenaService';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';
import { useSessionStore } from '@/stores/sessionStore';
import {
  HINT_COST_COINS,
  HINT_ENABLED_SESSIONS,
  PRACTICE_ROUND_SIZE,
  type GameModeSlug,
  type SessionType,
} from '@/types';

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function SessionRoute() {
  useLockedOrientation('portrait');
  const { type, subject, topic, testId, questId, levelId, challengeId, arenaSessionId } = useLocalSearchParams<{
    type: string;
    subject?: string;
    topic?: string;
    testId?: string;
    questId?: string;
    levelId?: string;
    challengeId?: string;
    arenaSessionId?: string;
  }>();

  const token = useAuthStore((s) => s.token);
  const setPlayerSnapshot = useRewardStore((s) => s.setPlayerSnapshot);
  const setResults = useRewardStore((s) => s.setResults);
  const sessionType = (type ?? 'practice') as SessionType;

  const {
    sessionId,
    sessionTitle,
    questions,
    currentIndex,
    combo,
    maxCombo,
    totalCoins,
    totalXp,
    resultItems,
    feedback,
    init,
    setFeedback,
    addResultItem,
    insertFollowUp,
    next,
    reset,
  } = useSessionStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newQuest, setNewQuest] = useState<{ id: string; title: string } | null>(null);
  // Hints and follow-up drills are keyed by question id so they survive moving
  // back and forth through the session.
  const [hints, setHints] = useState<Record<string, string>>({});
  const [hintPending, setHintPending] = useState(false);
  const [followUpIds, setFollowUpIds] = useState<Set<string>>(new Set());
  const [examAttemptId, setExamAttemptId] = useState<string | null>(null);
  const [examTestId, setExamTestId] = useState<string | null>(null);
  const [examAnswers, setExamAnswers] = useState<
    Array<{ questionId: string; selectedOption: number }>
  >([]);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [questIdState, setQuestIdState] = useState<string | null>(null);
  const [bookmarkIds, setBookmarkIds] = useState<Set<string>>(new Set());
  const [levelIdState, setLevelIdState] = useState<string | null>(null);
  const [gameModeSlug, setGameModeSlug] = useState<GameModeSlug>('standard');
  const [bossHp, setBossHp] = useState<number | null>(null);
  const [bossMaxHp, setBossMaxHp] = useState<number | null>(null);
  const [shields, setShields] = useState<number | null>(null);
  const [shieldsTotal, setShieldsTotal] = useState<number | null>(null);
  const [gameEnded, setGameEnded] = useState(false);
  const [challengeIdState, setChallengeIdState] = useState<string | null>(null);
  const [challengeAnswers, setChallengeAnswers] = useState<
    Array<{ questionId: string; selectedOption: number }>
  >([]);
  const [arenaSessionIdState, setArenaSessionIdState] = useState<string | null>(null);
  const [arenaAnswers, setArenaAnswers] = useState<
    Array<{ questionId: string; selectedOption: number }>
  >([]);
  const examAnswersRef = useRef(examAnswers);
  examAnswersRef.current = examAnswers;
  const finishingRef = useRef(false);

  const loadSession = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      const home = await fetchHome(token);
      setPlayerSnapshot(home.player);

      if (sessionType === 'mission') {
        const mission = await startMissionSession(token);
        init({
          sessionType: 'mission',
          sessionId: mission.sessionId,
          sessionTitle: mission.title,
          questions: mission.questions,
        });
      } else if (sessionType === 'quest' && questId) {
        const quest = await startQuest(token, questId);
        setQuestIdState(quest.questId);
        init({
          sessionType: 'quest',
          sessionId: quest.sessionId,
          sessionTitle: quest.title,
          questions: quest.questions,
        });
      } else if (sessionType === 'exam' && testId) {
        const exam = await startMockTest(token, testId);
        setExamAttemptId(exam.attemptId);
        setExamTestId(exam.testId);
        setTimerSeconds(exam.durationMinutes * 60);
        init({
          sessionType: 'exam',
          sessionTitle: exam.title,
          questions: exam.questions,
        });
      } else if (sessionType === 'challenge' && challengeId) {
        const challenge = await playChallenge(token, challengeId);
        setChallengeIdState(challenge.challengeId);
        setTimerSeconds(challenge.durationMinutes * 60);
        init({
          sessionType: 'challenge',
          sessionId: challenge.sessionId,
          sessionTitle: challenge.title,
          questions: challenge.questions,
        });
      } else if (sessionType === 'arena' && arenaSessionId) {
        const arena = await playArenaSession(token, arenaSessionId);
        setArenaSessionIdState(arena.arenaSessionId);
        setTimerSeconds(arena.durationMinutes * 60);
        init({
          sessionType: 'arena',
          sessionId: arena.sessionId,
          sessionTitle: arena.title,
          questions: arena.questions,
        });
      } else if (sessionType === 'game' && levelId) {
        const game = await startLevel(token, levelId);
        setLevelIdState(game.levelId);
        setGameModeSlug(game.gameModeSlug);
        if (game.timeLimitSeconds) setTimerSeconds(game.timeLimitSeconds);
        if (game.shields != null) {
          setShields(game.shields);
          setShieldsTotal(game.shields);
        }
        if (game.bossHp != null) {
          setBossHp(game.bossHp);
          setBossMaxHp(game.bossHp);
        }
        init({
          sessionType: 'game',
          sessionId: game.sessionId,
          sessionTitle: game.title,
          questions: game.questions,
        });
      } else {
        const session = await startPracticeSession(token, {
          subject: (subject as 'maths' | 'english' | 'reasoning') ?? 'maths',
          topic,
          count: PRACTICE_ROUND_SIZE,
        });
        init({
          sessionType: 'practice',
          sessionId: session.sessionId,
          sessionTitle: topic ? `${topic.replace(/-/g, ' ')} Practice` : 'Practice Session',
          questions: session.questions,
        });
        const ids = await fetchBookmarkIds(token);
        setBookmarkIds(new Set(ids));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session');
    } finally {
      setLoading(false);
    }
  }, [token, sessionType, subject, topic, testId, questId, levelId, challengeId, arenaSessionId, init, setPlayerSnapshot]);

  useEffect(() => {
    void loadSession();
    return () => reset();
  }, [loadSession, reset]);

  const question = questions[currentIndex];

  function goToResults(payload: Parameters<typeof setResults>[0]) {
    setResults(payload);
    reset();
    router.replace('/results');
  }

  async function handleSelect(option: number) {
    if (!token || !question) return;

    if (sessionType === 'exam' || sessionType === 'challenge' || sessionType === 'arena') {
      const currentAnswers =
        sessionType === 'exam' ? examAnswers : sessionType === 'challenge' ? challengeAnswers : arenaAnswers;
      const newAnswers = [...currentAnswers, { questionId: question.id, selectedOption: option }];
      if (sessionType === 'exam') setExamAnswers(newAnswers);
      else if (sessionType === 'challenge') setChallengeAnswers(newAnswers);
      else setArenaAnswers(newAnswers);

      if (currentIndex + 1 >= questions.length) {
        try {
          if (sessionType === 'exam') await finishExam(newAnswers);
          else if (sessionType === 'challenge') await finishChallenge(newAnswers);
          else await finishArena(newAnswers);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Submit failed');
        }
      } else {
        next();
      }
      return;
    }

    if (sessionType === 'game' && levelIdState && sessionId) {
      try {
        const result = await submitLevelAnswer(token, levelIdState, sessionId, question.id, option);
        setFeedback({
          isCorrect: result.isCorrect,
          correctAnswer: result.correctAnswer,
          explanation: result.explanation,
          coinsEarned: result.coinsEarned,
          xpEarned: result.xpEarned,
          comboLabel: result.comboLabel,
        });
        addResultItem({
          questionId: question.id,
          questionText: question.questionText,
          options: question.options,
          selectedOption: option,
          correctAnswer: result.correctAnswer,
          isCorrect: result.isCorrect,
          explanation: result.explanation,
          coinsEarned: result.coinsEarned,
          comboLabel: result.comboLabel,
        });
        if (result.gameState.bossHpRemaining != null) setBossHp(result.gameState.bossHpRemaining);
        if (result.gameState.shieldsRemaining != null) setShields(result.gameState.shieldsRemaining);
        if (result.sessionEnded) setGameEnded(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Submit failed');
      }
      return;
    }

    if (!sessionId) return;

    try {
      const result = await submitPracticeAnswer(token, sessionId, question.id, option);
      setFeedback({
        isCorrect: result.isCorrect,
        correctAnswer: result.correctAnswer,
        explanation: result.explanation,
        coinsEarned: result.coinsEarned,
        xpEarned: result.xpEarned,
        comboLabel: result.comboLabel,
      });
      addResultItem({
        questionId: question.id,
        questionText: question.questionText,
        options: question.options,
        selectedOption: option,
        correctAnswer: result.correctAnswer,
        isCorrect: result.isCorrect,
        explanation: result.explanation,
        coinsEarned: result.coinsEarned,
        comboLabel: result.comboLabel,
      });
      if (result.newQuest) setNewQuest(result.newQuest);
      if (result.followUpQuestion) {
        insertFollowUp(result.followUpQuestion);
        setFollowUpIds((prev) => new Set(prev).add(result.followUpQuestion!.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed');
    }
  }

  async function handleBuyHint() {
    if (!token || !sessionId || hintPending) return;
    const question = questions[currentIndex];
    if (!question || hints[question.id]) return;

    setHintPending(true);
    try {
      const result = await buyHint(token, sessionId, question.id);
      setHints((prev) => ({ ...prev, [question.id]: result.hint }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not unlock the hint');
    } finally {
      setHintPending(false);
    }
  }

  async function finishChallenge(allAnswers: Array<{ questionId: string; selectedOption: number }>) {
    if (!token || !sessionId || !challengeIdState) return;
    const result = await submitChallenge(token, challengeIdState, sessionId, allAnswers, randomUuid());
    goToResults({
      sessionType: 'challenge',
      title: `Challenge ${result.code}`,
      correct: result.score,
      total: result.total,
      coinsEarned: result.podium.find((p) => p.isYou)?.coinsEarned ?? 0,
      xpEarned: result.youWon ? 30 : 0,
      bonusLines: result.youWon
        ? [{ label: 'First to finish — you won!', coins: result.winnerCoins, xp: 30 }]
        : result.winnerId
          ? [{ label: 'Race over — someone finished first', coins: 0, xp: 0 }]
          : [],
      items: result.results.map((r) => ({
        questionId: r.questionId,
        questionText: r.questionText,
        options: r.options,
        selectedOption: r.selectedOption,
        correctAnswer: r.correctAnswer,
        isCorrect: r.isCorrect,
        explanation: r.explanation,
        coinsEarned: 0,
      })),
    });
  }

  async function finishArena(allAnswers: Array<{ questionId: string; selectedOption: number }>) {
    if (!token || !sessionId || !arenaSessionIdState) return;
    const result = await submitArenaSession(
      token,
      arenaSessionIdState,
      sessionId,
      allAnswers,
      randomUuid(),
    );
    goToResults({
      sessionType: 'arena',
      title: 'Arena Match',
      correct: result.score,
      total: result.total,
      coinsEarned: result.podium.find((p) => p.isYou)?.coinsEarned ?? 0,
      xpEarned: 0,
      bonusLines: result.allFinished
        ? [{ label: 'Arena complete — back to your world', coins: 0, xp: 0 }]
        : [{ label: 'Waiting for other players…', coins: 0, xp: 0 }],
      items: result.results.map((r) => ({
        questionId: r.questionId,
        questionText: r.questionText,
        options: r.options,
        selectedOption: r.selectedOption,
        correctAnswer: r.correctAnswer,
        isCorrect: r.isCorrect,
        explanation: r.explanation,
        coinsEarned: 0,
      })),
    });
  }

  async function finishExam(allAnswers: Array<{ questionId: string; selectedOption: number }>) {
    if (!token || !examTestId || !examAttemptId) return;
    const result = await submitMockTest(token, examTestId, examAttemptId, allAnswers, randomUuid());
    goToResults({
      sessionType: 'exam',
      title: result.title,
      correct: result.correct,
      total: result.total,
      coinsEarned: 0,
      xpEarned: 0,
      bonusLines: [],
      sectionScores: result.sectionScores,
      items: result.items.map((item) => ({
        questionId: item.questionId,
        questionText: item.questionText,
        options: item.options,
        selectedOption: item.selectedOption,
        correctAnswer: item.correctAnswer,
        isCorrect: item.isCorrect,
        explanation: item.explanation,
        coinsEarned: 0,
        subject: item.subject,
      })),
    });
  }

  useEffect(() => {
    const isTimed =
      (sessionType === 'exam' || sessionType === 'challenge' || sessionType === 'arena') &&
      timerSeconds !== null;
    if (!isTimed || timerSeconds === null) return;
    if (timerSeconds <= 0) {
      if (!finishingRef.current && token) {
        finishingRef.current = true;
        if (sessionType === 'exam') void finishExam(examAnswersRef.current);
        else if (sessionType === 'challenge' && sessionId && challengeIdState) {
          void finishChallenge(challengeAnswers);
        } else if (sessionType === 'arena' && sessionId && arenaSessionIdState) {
          void finishArena(arenaAnswers);
        }
      }
      return;
    }
    const id = setInterval(() => setTimerSeconds((t) => (t !== null ? t - 1 : t)), 1000);
    return () => clearInterval(id);
  }, [sessionType, timerSeconds, token, sessionId, challengeIdState, arenaSessionIdState]);

  useEffect(() => {
    if (sessionType !== 'game' || gameModeSlug !== 'speed-run' || timerSeconds === null) return;
    if (timerSeconds <= 0) {
      if (!finishingRef.current && token && sessionId) {
        finishingRef.current = true;
        void finishGame();
      }
      return;
    }
    const id = setInterval(() => setTimerSeconds((t) => (t !== null ? t - 1 : t)), 1000);
    return () => clearInterval(id);
  }, [sessionType, gameModeSlug, timerSeconds, token, sessionId]);

  async function finishMission() {
    if (!token || !sessionId) return;
    const result = await completeMission(token, sessionId, randomUuid());
    const items = questions.map((q) => {
      const r = result.results.find((x) => x.questionId === q.id);
      const local = resultItems.find((x) => x.questionId === q.id);
      return {
        questionId: q.id,
        questionText: q.questionText,
        options: q.options,
        selectedOption: local?.selectedOption ?? 0,
        correctAnswer: r?.correctAnswer ?? 0,
        isCorrect: r?.isCorrect ?? false,
        explanation: r?.explanation,
        coinsEarned: r?.coinsEarned ?? 0,
        comboLabel: r?.comboLabel,
      };
    });
    goToResults({
      sessionType: 'mission',
      title: result.title,
      correct: result.score,
      total: result.total,
      coinsEarned: result.coinsEarned,
      xpEarned: result.xpEarned,
      maxCombo: result.maxCombo,
      streak: result.streak,
      bonusLines: result.bonusLines,
      items,
    });
  }

  async function finishQuest() {
    if (!token || !sessionId || !questIdState) return;
    const result = await completeQuest(token, questIdState, sessionId, randomUuid());
    const items = questions.map((q) => {
      const r = result.results.find((x) => x.questionId === q.id);
      const local = resultItems.find((x) => x.questionId === q.id);
      return {
        questionId: q.id,
        questionText: q.questionText,
        options: q.options,
        selectedOption: local?.selectedOption ?? 0,
        correctAnswer: r?.correctAnswer ?? 0,
        isCorrect: r?.isCorrect ?? false,
        explanation: r?.explanation,
        coinsEarned: r?.coinsEarned ?? 0,
        comboLabel: r?.comboLabel,
      };
    });
    goToResults({
      sessionType: 'quest',
      title: result.title,
      correct: result.score,
      total: result.total,
      coinsEarned: result.coinsEarned,
      xpEarned: result.xpEarned,
      maxCombo: result.maxCombo,
      bonusLines: result.bonusLines,
      items,
    });
  }

  async function finishGame() {
    if (!token || !sessionId || !levelIdState) return;
    const result = await completeLevel(token, levelIdState, sessionId, randomUuid());
    goToResults({
      sessionType: 'game',
      title: result.title,
      correct: result.correct,
      total: result.total,
      coinsEarned: result.coinsEarned,
      xpEarned: result.xpEarned,
      maxCombo,
      bonusLines: [
        {
          label: result.passed ? (result.bossDefeated ? 'Boss Defeated!' : result.reason) : result.reason,
          coins: 0,
          xp: 0,
        },
      ],
      items: result.results.map((r) => ({
        questionId: r.questionId,
        questionText: r.questionText,
        options: r.options,
        selectedOption: r.selectedOption,
        correctAnswer: r.correctAnswer,
        isCorrect: r.isCorrect,
        explanation: r.explanation,
        coinsEarned: r.coinsEarned,
      })),
    });
  }

  async function handleNext() {
    if (sessionType === 'game') {
      if (gameEnded || currentIndex + 1 >= questions.length) {
        try {
          await finishGame();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Level complete failed');
        }
        return;
      }
      next();
      return;
    }

    if (sessionType === 'exam') {
      const allAnswers = [...examAnswers];
      if (currentIndex + 1 >= questions.length) {
        try {
          await finishExam(allAnswers);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Exam submit failed');
        }
      } else {
        next();
      }
      return;
    }

    if (currentIndex + 1 >= questions.length) {
      if (!token) return;

      if (sessionType === 'mission') {
        try {
          await finishMission();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Mission complete failed');
        }
        return;
      }

      if (sessionType === 'quest') {
        try {
          await finishQuest();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Quest complete failed');
        }
        return;
      }

      let bonusLines: Array<{ label: string; coins: number; xp: number }> = [];
      let finalCoins = totalCoins;
      let finalXp = totalXp;
      let perfectScore = false;

      if (sessionId) {
        try {
          const fin = await finalizePracticeSession(token, sessionId, randomUuid());
          bonusLines = fin.bonusLines ?? [];
          perfectScore = fin.perfectScore ?? false;
          finalCoins = fin.coinsEarned;
          finalXp = fin.xpEarned;
        } catch {
          // optional bonus
        }
      }

      goToResults({
        sessionType: 'practice',
        title: sessionTitle,
        correct: resultItems.filter((r) => r.isCorrect).length,
        total: resultItems.length,
        coinsEarned: finalCoins,
        xpEarned: finalXp,
        maxCombo,
        bonusLines,
        perfectScore,
        items: resultItems,
      });
      return;
    }

    next();
  }

  async function handleToggleBookmark() {
    if (!token || !question || sessionType !== 'practice') return;
    const wasBookmarked = bookmarkIds.has(question.id);
    try {
      const nowBookmarked = await toggleBookmark(token, question.id, wasBookmarked);
      setBookmarkIds((prev) => {
        const next = new Set(prev);
        if (nowBookmarked) next.add(question.id);
        else next.delete(question.id);
        return next;
      });
    } catch {
      // ignore bookmark errors during session
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.neonCyan} size="large" />
      </View>
    );
  }

  if (error || !question) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? 'No questions'}</Text>
      </View>
    );
  }

  const showGameTimer =
    sessionType === 'game' && gameModeSlug === 'speed-run' && timerSeconds != null;
  const hintsAllowed = HINT_ENABLED_SESSIONS.includes(sessionType);

  return (
    <>
      {sessionType === 'game' && bossHp != null && bossMaxHp != null ? (
        <View style={styles.gameHud}>
          <BossHpBar hp={bossHp} maxHp={bossMaxHp} bossName={sessionTitle.toUpperCase()} />
        </View>
      ) : null}
      {sessionType === 'game' && shields != null && shieldsTotal != null ? (
        <View style={styles.gameHud}>
          <SurvivalShields total={shieldsTotal} remaining={shields} />
        </View>
      ) : null}
      <QuestionUI
        question={question}
        index={currentIndex}
        total={questions.length}
        sessionType={sessionType}
        combo={combo}
        timerSeconds={
          sessionType === 'exam' || sessionType === 'challenge' || showGameTimer ? timerSeconds : null
        }
        feedback={sessionType === 'exam' || sessionType === 'challenge' ? null : feedback}
        bookmarked={sessionType === 'practice' ? bookmarkIds.has(question.id) : undefined}
        onToggleBookmark={sessionType === 'practice' ? () => void handleToggleBookmark() : undefined}
        onSelect={(option) => void handleSelect(option)}
        onNext={() => void handleNext()}
        hint={hints[question.id]}
        hintCost={HINT_COST_COINS}
        hintPending={hintPending}
        onBuyHint={hintsAllowed ? () => void handleBuyHint() : undefined}
        isFollowUp={followUpIds.has(question.id)}
      />
      <QuestDiscoveredModal
        visible={Boolean(newQuest)}
        title={newQuest?.title ?? ''}
        onStart={() => {
          setNewQuest(null);
          if (newQuest?.id) {
            router.push({ pathname: '/session', params: { type: 'quest', questId: newQuest.id } });
          }
        }}
        onDismiss={() => setNewQuest(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  error: {
    color: colors.errorSoft,
    textAlign: 'center',
    fontWeight: '600',
  },
  gameHud: {
    position: 'absolute',
    top: 48,
    left: 20,
    right: 20,
    zIndex: 10,
  },
});
