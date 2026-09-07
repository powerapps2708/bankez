import { apiRequest } from '@/services/apiClient';
import type { PlayerSummary } from '@/types';

export type QuickMathsQuestion = {
  prompt: string;
  options: number[];
  answerIndex: number;
};

export type QuickMathsRun = {
  runId: string;
  durationSeconds: number;
  coinsPerCorrect: number;
  questions: QuickMathsQuestion[];
};

export type QuickMathsStatus = {
  bestScore: number;
  playsToday: number;
  coinsEarnedToday: number;
  coinsPerCorrect: number;
  durationSeconds: number;
};

export type QuickMathsAnswer = {
  index: number;
  selected: number;
  ms: number;
};

export type QuickMathsResult = {
  score: number;
  correct: number;
  wrong: number;
  answered: number;
  bestStreak: number;
  fastestMs: number | null;
  coinsEarned: number;
  bestScore: number;
  isNewBest: boolean;
  player: PlayerSummary;
};

export async function fetchQuickMathsStatus(token: string): Promise<QuickMathsStatus> {
  return apiRequest<QuickMathsStatus>('/arcade/quick-maths/status', { token });
}

export async function startQuickMaths(token: string): Promise<QuickMathsRun> {
  return apiRequest<QuickMathsRun>('/arcade/quick-maths/start', { method: 'POST', token });
}

export async function submitQuickMaths(
  token: string,
  runId: string,
  answers: QuickMathsAnswer[],
  idempotencyKey: string,
): Promise<QuickMathsResult> {
  return apiRequest<QuickMathsResult>(`/arcade/quick-maths/${runId}/submit`, {
    method: 'POST',
    token,
    body: { answers },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
