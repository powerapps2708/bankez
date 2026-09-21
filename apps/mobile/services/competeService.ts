import { apiRequest } from '@/services/apiClient';
import type { ChallengeLobby, OpenChallengeLobby, Question, Subject } from '@/types';

export async function createChallenge(
  token: string,
  params: {
    subject: Subject;
    questionCount?: number;
    durationMinutes?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    maxPlayers?: number;
    isPublic?: boolean;
  },
) {
  return apiRequest<ChallengeLobby>('/challenges', { method: 'POST', token, body: params });
}

export async function fetchOpenLobbies(token: string): Promise<OpenChallengeLobby[]> {
  return apiRequest<OpenChallengeLobby[]>('/challenges/open', { token });
}

export async function fetchChallengeLobby(token: string, code: string): Promise<ChallengeLobby> {
  return apiRequest<ChallengeLobby>(`/challenges/${code.toUpperCase()}`, { token });
}

export async function joinChallenge(token: string, code: string) {
  return apiRequest<{ challengeId: string; code: string }>(`/challenges/${code.toUpperCase()}/join`, {
    method: 'POST',
    token,
  });
}

export async function leaveChallenge(token: string, code: string) {
  return apiRequest<{ left: boolean; cancelled: boolean }>(
    `/challenges/${code.toUpperCase()}/leave`,
    { method: 'POST', token },
  );
}

/** Join a friend's waiting lobby using their short player ID. */
export async function joinByPlayerId(token: string, shortId: string) {
  return apiRequest<{ challengeId: string; code: string }>(
    `/challenges/invite/${shortId.trim().toUpperCase()}`,
    { method: 'POST', token },
  );
}

export async function startChallenge(token: string, challengeId: string) {
  return apiRequest<{ challengeId: string; status: string; participantCount: number }>(
    `/challenges/${challengeId}/start`,
    { method: 'POST', token },
  );
}

export async function playChallenge(token: string, challengeId: string) {
  return apiRequest<{
    sessionId: string;
    challengeId: string;
    title: string;
    sessionType: 'challenge';
    durationMinutes: number;
    questions: Question[];
  }>(`/challenges/${challengeId}/play`, { method: 'POST', token });
}

export async function submitChallenge(
  token: string,
  challengeId: string,
  sessionId: string,
  answers: Array<{ questionId: string; selectedOption: number }>,
  idempotencyKey: string,
) {
  return apiRequest<{
    challengeId: string;
    code: string;
    score: number;
    total: number;
    winnerId: string | null;
    winnerCoins: number;
    youWon?: boolean;
    allFinished: boolean;
    podium: Array<{
      userId: string;
      displayName: string;
      score: number;
      coinsEarned: number;
      isYou: boolean;
      isWinner?: boolean;
    }>;
    results: Array<{
      questionId: string;
      questionText: string;
      options: string[];
      selectedOption: number;
      correctAnswer: number;
      isCorrect: boolean;
      explanation: string | null;
    }>;
  }>(`/challenges/${challengeId}/submit`, {
    method: 'POST',
    token,
    body: { sessionId, answers },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
