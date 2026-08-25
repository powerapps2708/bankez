import { apiRequest } from '@/services/apiClient';
import type { Question, Subject } from '@/types';

export interface ArenaConfig {
  id: string;
  ownerId: string;
  ownerName: string;
  visibility: 'open' | 'friends' | 'invite' | 'locked';
  gameModeSlug: string;
  subject: Subject;
  questionCount: number;
  durationMinutes: number;
  difficulty?: string | null;
  maxPlayers: number;
  isOwner: boolean;
}

export interface ArenaLobbyParticipant {
  userId: string;
  displayName: string;
  ready: boolean;
  score: number;
  coinsEarned: number;
  finished: boolean;
  isYou?: boolean;
}

export interface ArenaLobby {
  id: string;
  status: string;
  gameModeSlug: string;
  subject: Subject;
  questionCount: number;
  durationMinutes: number;
  isHost: boolean;
  participants: ArenaLobbyParticipant[];
}

export interface ArenaPageData {
  arena: ArenaConfig;
  activeSession: ArenaLobby | null;
}

export async function fetchMyArena(token: string): Promise<ArenaPageData> {
  return apiRequest<ArenaPageData>('/arena/me', { token });
}

export async function fetchArenaByOwner(token: string, ownerId: string): Promise<ArenaPageData> {
  return apiRequest<ArenaPageData>(`/arena/owner/${ownerId}`, { token });
}

export async function updateArenaConfig(
  token: string,
  config: Partial<{
    visibility: ArenaConfig['visibility'];
    gameModeSlug: string;
    subject: Subject;
    questionCount: number;
    durationMinutes: number;
    difficulty: 'easy' | 'medium' | 'hard';
  }>,
) {
  return apiRequest<ArenaConfig>('/arena/me', { method: 'PATCH', token, body: config });
}

export async function createArenaLobby(token: string) {
  return apiRequest<ArenaLobby>('/arena/me/lobby', { method: 'POST', token });
}

export async function fetchArenaSession(token: string, sessionId: string) {
  return apiRequest<ArenaLobby>(`/arena/sessions/${sessionId}`, { token });
}

export async function joinArenaSession(token: string, sessionId: string) {
  return apiRequest<ArenaLobby>(`/arena/sessions/${sessionId}/join`, { method: 'POST', token });
}

export async function setArenaReady(token: string, sessionId: string, ready: boolean) {
  return apiRequest<ArenaLobby>(`/arena/sessions/${sessionId}/ready`, {
    method: 'POST',
    token,
    body: { ready },
  });
}

export async function startArenaSession(token: string, sessionId: string) {
  return apiRequest<ArenaLobby>(`/arena/sessions/${sessionId}/start`, { method: 'POST', token });
}

export async function playArenaSession(token: string, sessionId: string) {
  return apiRequest<{
    sessionId: string;
    arenaSessionId: string;
    title: string;
    sessionType: 'arena';
    gameModeSlug: string;
    durationMinutes: number;
    questions: Question[];
  }>(`/arena/sessions/${sessionId}/play`, { method: 'POST', token });
}

export async function submitArenaSession(
  token: string,
  arenaSessionId: string,
  gameSessionId: string,
  answers: Array<{ questionId: string; selectedOption: number }>,
  idempotencyKey: string,
) {
  return apiRequest<{
    arenaSessionId: string;
    score: number;
    total: number;
    winnerId: string | null;
    winnerCoins: number;
    allFinished: boolean;
    podium: Array<{
      userId: string;
      displayName: string;
      score: number;
      coinsEarned: number;
      isYou: boolean;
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
  }>(`/arena/sessions/${arenaSessionId}/submit`, {
    method: 'POST',
    token,
    body: { gameSessionId, answers },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
