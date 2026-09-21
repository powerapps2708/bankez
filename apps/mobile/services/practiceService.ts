import { apiRequest, ApiError } from '@/services/apiClient';
import { enqueueOfflineRequest, isNetworkError } from '@/utils/offlineQueue';
import type {
  AnswerFeedback,
  HintResult,
  PracticeSessionStart,
  Question,
  Subject,
} from '@/types';

export interface PracticeTopic {
  slug: string;
  name: string;
  questionCount: number;
  mastery: number | null;
}

export async function fetchPracticeTopics(
  token: string,
  subject: Subject,
): Promise<PracticeTopic[]> {
  return apiRequest<PracticeTopic[]>(`/practice/topics?subject=${subject}`, { token });
}

export async function startPracticeSession(
  token: string,
  params: {
    subject: Subject;
    topic?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    count?: number;
    mode?: 'quick' | 'topic' | 'mixed' | 'weak' | 'daily' | 'random';
  },
): Promise<PracticeSessionStart> {
  return apiRequest<PracticeSessionStart>('/practice/session', {
    method: 'POST',
    token,
    body: params,
  });
}

export async function fetchPracticeAnalytics(token: string, subject?: Subject) {
  const q = subject ? `?subject=${subject}` : '';
  return apiRequest<{
    totalAttempts: number;
    subjectStats: Array<{
      subject: string;
      attempted: number;
      correct: number;
      accuracy: number;
      averageTimeMs: number | null;
    }>;
    topicStats: Array<{
      topic: string;
      subject: string;
      attempted: number;
      correct: number;
      accuracy: number;
      averageTimeMs: number | null;
    }>;
    recommendations: string[];
  }>(`/practice/analytics${q}`, { token });
}

export async function submitPracticeAnswer(
  token: string,
  sessionId: string,
  questionId: string,
  selectedOption: number,
): Promise<AnswerFeedback> {
  return apiRequest<AnswerFeedback>(`/practice/session/${sessionId}/answer`, {
    method: 'POST',
    token,
    body: { questionId, selectedOption },
  });
}

/** Spends coins to reveal the method hint for a question the learner is stuck on. */
export async function buyHint(
  token: string,
  sessionId: string,
  questionId: string,
): Promise<HintResult> {
  return apiRequest<HintResult>(`/practice/session/${sessionId}/hint`, {
    method: 'POST',
    token,
    body: { questionId },
  });
}

export async function finalizePracticeSession(
  token: string,
  sessionId: string,
  idempotencyKey: string,
) {
  const path = `/practice/session/${sessionId}/submit`;
  const headers = { 'Idempotency-Key': idempotencyKey };
  try {
    return await apiRequest<{
      sessionId: string;
      answered: number;
      correct: number;
      coinsEarned: number;
      xpEarned: number;
      bonusLines: Array<{ label: string; coins: number; xp: number }>;
      perfectScore: boolean;
    }>(path, {
      method: 'POST',
      token,
      headers,
    });
  } catch (err) {
    if (isNetworkError(err)) {
      await enqueueOfflineRequest({
        path,
        method: 'POST',
        headers,
      });
      throw new ApiError('Saved offline — will sync when back online', 'OFFLINE_QUEUED', 0, true);
    }
    throw err;
  }
}

export interface MissionToday {
  id: string;
  title: string;
  total: number;
  progress: number;
  completed: boolean;
  rewards: { coins: number; xp: number };
  questions?: Question[];
}

export async function startMissionSession(token: string) {
  return apiRequest<{
    sessionId: string;
    missionId: string;
    title: string;
    sessionType: 'mission';
    questions: Question[];
  }>('/missions/start', { method: 'POST', token });
}

export async function completeMission(token: string, sessionId: string, idempotencyKey: string) {
  return apiRequest<{
    missionId: string;
    title: string;
    score: number;
    total: number;
    coinsEarned: number;
    xpEarned: number;
    maxCombo: number;
    streak: number;
    bonusLines: Array<{ label: string; coins: number; xp: number }>;
    results: Array<{
      questionId: string;
      isCorrect: boolean;
      correctAnswer: number;
      explanation: string | null;
      coinsEarned: number;
      comboLabel: string | null;
    }>;
  }>('/missions/complete', {
    method: 'POST',
    token,
    body: { sessionId, idempotencyKey },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export async function fetchMissionToday(token: string): Promise<MissionToday> {
  return apiRequest<MissionToday>('/missions/today', { token });
}
