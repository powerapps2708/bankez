import { create } from 'zustand';
import type { Question, SessionType } from '@/types';
import type { SessionResultItem } from '@/stores/rewardStore';

interface SessionState {
  sessionType: SessionType | null;
  sessionId: string | null;
  sessionTitle: string;
  questions: Question[];
  currentIndex: number;
  combo: number;
  maxCombo: number;
  totalCoins: number;
  totalXp: number;
  resultItems: SessionResultItem[];
  answered: Record<string, number>;
  feedback: {
    isCorrect: boolean;
    correctAnswer: number;
    explanation?: string | null;
    solution?: string | null;
    coinsEarned: number;
    xpEarned: number;
    comboLabel?: string | null;
  } | null;
  init: (params: {
    sessionType: SessionType;
    sessionId?: string;
    sessionTitle?: string;
    questions: Question[];
  }) => void;
  setFeedback: (feedback: SessionState['feedback']) => void;
  addResultItem: (item: SessionResultItem) => void;
  recordAnswer: (questionId: string, option: number) => void;
  /** Inserts the extra drill earned by buying a hint, right after the current question. */
  insertFollowUp: (question: Question) => void;
  next: () => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessionType: null,
  sessionId: null,
  sessionTitle: 'Practice Session',
  questions: [],
  currentIndex: 0,
  combo: 0,
  maxCombo: 0,
  totalCoins: 0,
  totalXp: 0,
  resultItems: [],
  answered: {},
  feedback: null,

  init: ({ sessionType, sessionId, sessionTitle, questions }) =>
    set({
      sessionType,
      sessionId: sessionId ?? null,
      sessionTitle: sessionTitle ?? 'Practice Session',
      questions,
      currentIndex: 0,
      combo: 0,
      maxCombo: 0,
      totalCoins: 0,
      totalXp: 0,
      resultItems: [],
      answered: {},
      feedback: null,
    }),

  setFeedback: (feedback) =>
    set((state) => {
      const nextCombo = feedback?.isCorrect ? state.combo + 1 : 0;
      return {
        feedback,
        combo: nextCombo,
        maxCombo: Math.max(state.maxCombo, nextCombo),
        totalCoins: state.totalCoins + (feedback?.coinsEarned ?? 0),
        totalXp: state.totalXp + (feedback?.xpEarned ?? 0),
      };
    }),

  addResultItem: (item) =>
    set((state) => ({
      resultItems: [...state.resultItems, item],
    })),

  recordAnswer: (questionId, option) =>
    set((state) => ({
      answered: { ...state.answered, [questionId]: option },
    })),

  insertFollowUp: (question) =>
    set((state) => {
      if (state.questions.some((q) => q.id === question.id)) return state;
      // Slotted immediately after the hinted question rather than appended, so
      // the method is applied while it is still fresh.
      const questions = [...state.questions];
      questions.splice(state.currentIndex + 1, 0, question);
      return { questions };
    }),

  next: () =>
    set((state) => ({
      currentIndex: Math.min(state.currentIndex + 1, state.questions.length),
      feedback: null,
    })),

  reset: () =>
    set({
      sessionType: null,
      sessionId: null,
      sessionTitle: 'Practice Session',
      questions: [],
      currentIndex: 0,
      combo: 0,
      maxCombo: 0,
      totalCoins: 0,
      totalXp: 0,
      resultItems: [],
      answered: {},
      feedback: null,
    }),
}));
