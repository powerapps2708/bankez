import { apiRequest } from '@/services/apiClient';
import type { GameModeSlug, Question, WorldMapData } from '@/types';

export async function fetchWorldMap(token: string): Promise<WorldMapData> {
  return apiRequest<WorldMapData>('/worlds/map', { token });
}

export async function startLevel(token: string, levelId: string) {
  return apiRequest<{
    sessionId: string;
    levelId: string;
    title: string;
    sessionType: 'game';
    gameModeSlug: GameModeSlug;
    gameMode: { slug: GameModeSlug; name: string; description: string };
    questions: Question[];
    timeLimitSeconds: number | null;
    shields: number | null;
    bossHp: number | null;
  }>(`/levels/${levelId}/start`, { method: 'POST', token });
}

export async function submitLevelAnswer(
  token: string,
  levelId: string,
  sessionId: string,
  questionId: string,
  selectedOption: number,
) {
  return apiRequest<{
    isCorrect: boolean;
    correctAnswer: number;
    explanation: string | null;
    coinsEarned: number;
    xpEarned: number;
    combo: number;
    comboLabel: string | null;
    gameState: {
      shieldsRemaining?: number;
      bossHpRemaining?: number;
      bossMaxHp?: number;
      correctCount: number;
    };
    sessionEnded: boolean;
  }>(`/levels/${levelId}/answer`, {
    method: 'POST',
    token,
    body: { sessionId, questionId, selectedOption },
  });
}

export async function completeLevel(token: string, levelId: string, sessionId: string, idempotencyKey: string) {
  return apiRequest<{
    levelId: string;
    title: string;
    passed: boolean;
    reason: string;
    correct: number;
    total: number;
    coinsEarned: number;
    xpEarned: number;
    gameModeSlug: GameModeSlug;
    bossDefeated: boolean;
    shieldsRemaining?: number;
    results: Array<{
      questionId: string;
      questionText: string;
      options: string[];
      selectedOption: number;
      correctAnswer: number;
      isCorrect: boolean;
      explanation: string | null;
      coinsEarned: number;
    }>;
  }>(`/levels/${levelId}/complete`, {
    method: 'POST',
    token,
    body: { sessionId },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
