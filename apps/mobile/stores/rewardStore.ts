import { create } from 'zustand';
import type { PlayerSummary, SessionType } from '@/types';

export interface SessionResultItem {
  questionId: string;
  questionText: string;
  options: string[];
  selectedOption: number;
  correctAnswer: number;
  isCorrect: boolean;
  explanation?: string | null;
  solution?: string | null;
  coinsEarned: number;
  comboLabel?: string | null;
  subject?: string;
}

export interface SessionResultsPayload {
  sessionType: SessionType;
  title: string;
  correct: number;
  total: number;
  coinsEarned: number;
  xpEarned: number;
  maxCombo?: number;
  streak?: number;
  bonusLines: Array<{ label: string; coins: number; xp: number }>;
  perfectScore?: boolean;
  sectionScores?: Record<string, { correct: number; total: number; score: number }>;
  items: SessionResultItem[];
}

interface RewardState {
  lastResults: SessionResultsPayload | null;
  playerSnapshot: PlayerSummary | null;
  setPlayerSnapshot: (snapshot: PlayerSummary) => void;
  setResults: (results: SessionResultsPayload) => void;
  clearResults: () => void;
  consumeSnapshot: () => PlayerSummary | null;
}

export const useRewardStore = create<RewardState>((set, get) => ({
  lastResults: null,
  playerSnapshot: null,

  setPlayerSnapshot: (snapshot) => set({ playerSnapshot: snapshot }),

  setResults: (results) => set({ lastResults: results }),

  clearResults: () => set({ lastResults: null }),

  consumeSnapshot: () => {
    const snap = get().playerSnapshot;
    set({ playerSnapshot: null });
    return snap;
  },
}));
