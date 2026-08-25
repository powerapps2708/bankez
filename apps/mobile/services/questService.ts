import { apiRequest } from '@/services/apiClient';
import type { Question } from '@/types';

export interface ActiveQuest {
  id: string;
  type: string;
  title: string;
  status: string;
  progress: number;
  total: number;
  topicSlug: string | null;
  rewards: { coins: number; xp: number };
}

export async function fetchActiveQuests(token: string): Promise<ActiveQuest[]> {
  return apiRequest<ActiveQuest[]>('/quests/active', { token });
}

export async function startQuest(token: string, questId: string) {
  return apiRequest<{
    sessionId: string;
    questId: string;
    title: string;
    sessionType: 'quest';
    questions: Question[];
  }>(`/quests/${questId}/start`, { method: 'POST', token });
}

export async function completeQuest(token: string, questId: string, sessionId: string, idempotencyKey: string) {
  return apiRequest<{
    questId: string;
    title: string;
    score: number;
    total: number;
    coinsEarned: number;
    xpEarned: number;
    maxCombo: number;
    bonusLines: Array<{ label: string; coins: number; xp: number }>;
    results: Array<{
      questionId: string;
      isCorrect: boolean;
      correctAnswer: number;
      explanation: string | null;
      coinsEarned: number;
      comboLabel: string | null;
    }>;
  }>(`/quests/${questId}/complete`, {
    method: 'POST',
    token,
    body: { sessionId, idempotencyKey },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
