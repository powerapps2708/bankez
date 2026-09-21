import { apiRequest } from '@/services/apiClient';
import type { Question } from '@/types';

export interface MockTestSummary {
  id: string;
  title: string;
  examType: string;
  durationMinutes: number;
  totalQuestions: number;
  negativeMarking: number;
  lastScore: number | null;
  bestScore?: number | null;
  attemptsCount?: number;
  completed?: boolean;
}

export async function fetchMockTests(token: string): Promise<MockTestSummary[]> {
  return apiRequest<MockTestSummary[]>('/tests', { token });
}

export async function startMockTest(token: string, testId: string) {
  return apiRequest<{
    attemptId: string;
    testId: string;
    title: string;
    durationMinutes: number;
    negativeMarking: number;
    sessionType: 'exam';
    questions: Question[];
  }>(`/tests/${testId}/start`, { method: 'POST', token });
}

export async function submitMockTest(
  token: string,
  testId: string,
  attemptId: string,
  answers: Array<{ questionId: string; selectedOption: number }>,
  idempotencyKey: string,
) {
  return apiRequest<{
    testId: string;
    title: string;
    score: number;
    total: number;
    correct: number;
    wrong: number;
    sectionScores: Record<string, { correct: number; total: number; score: number }>;
    items: Array<{
      questionId: string;
      questionText: string;
      options: string[];
      selectedOption: number;
      correctAnswer: number;
      isCorrect: boolean;
      explanation: string | null;
      subject: string;
    }>;
  }>(`/tests/${testId}/submit`, {
    method: 'POST',
    token,
    body: { attemptId, answers, idempotencyKey },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
