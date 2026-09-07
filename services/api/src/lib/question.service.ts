import crypto from 'node:crypto';
import type { Prisma, Question } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { Difficulty } from '@bankez/shared-types';
import { QUICK_MATHS_SESSION_TYPE } from '../engines/arcade.engine.js';

export function computeContentHash(questionText: string, options: string[]): string {
  const normalized = [
    questionText.trim().toLowerCase().replace(/\s+/g, ' '),
    ...options.map((o) => o.trim().toLowerCase()),
  ].join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 32);
}

export function formatPyqSource(q: {
  examBody?: string | null;
  examYear?: number | null;
  paperLabel?: string | null;
  questionNumber?: number | null;
}): string | null {
  if (!q.examBody || !q.examYear) return null;
  // These questions are modelled on the shape of a real paper with fresh
  // numbers, not lifted from it, so the label says "pattern" rather than
  // implying the learner is looking at the original question.
  const parts = [`${q.examBody} ${q.examYear} pattern`];
  if (q.paperLabel) parts.push(q.paperLabel);
  return parts.join(' · ');
}

export function getQuestionKind(q: {
  questionText: string;
  examBody?: string | null;
  examYear?: number | null;
}): 'demo' | 'pyq' | 'practice' {
  if (q.questionText.startsWith('[PYQ]')) return 'demo';
  if (q.examBody && q.examYear) return 'pyq';
  return 'practice';
}

export function stripQuestionForClient(q: Question) {
  const questionKind = getQuestionKind(q);
  return {
    id: q.id,
    questionText: q.questionText,
    options: q.options as string[],
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    examBody: q.examBody ?? undefined,
    examYear: q.examYear ?? undefined,
    paperLabel: q.paperLabel ?? undefined,
    questionNumber: q.questionNumber ?? undefined,
    pyqSource: questionKind === 'pyq' ? formatPyqSource(q) : undefined,
    questionKind,
    // The hint text itself stays server-side until it is paid for.
    hasHint: Boolean(q.hint),
  };
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function pickRandomQuestions(
  prisma: PrismaClient,
  where: Prisma.QuestionWhereInput,
  count: number,
  excludeIds: string[] = [],
): Promise<Question[]> {
  const pool = await prisma.question.findMany({
    where: {
      ...where,
      isActive: true,
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
  });

  if (pool.length === 0) return [];
  return shuffle(pool).slice(0, Math.min(count, pool.length));
}

/** Difficulty mix by level — occasional easy questions in harder tiers. */
export function difficultyMixForLevel(levelNumber: number): Record<Difficulty, number> {
  if (levelNumber <= 10) return { easy: 0.8, medium: 0.2, hard: 0 };
  if (levelNumber <= 25) return { easy: 0.3, medium: 0.5, hard: 0.2 };
  if (levelNumber <= 50) return { easy: 0.15, medium: 0.25, hard: 0.6 };
  return { easy: 0.1, medium: 0.2, hard: 0.7 };
}

export async function pickQuestionsForLevel(
  prisma: PrismaClient,
  baseWhere: Prisma.QuestionWhereInput,
  count: number,
  levelNumber: number,
  excludeIds: string[] = [],
): Promise<Question[]> {
  const mix = difficultyMixForLevel(levelNumber);
  const picked: Question[] = [];
  const usedIds = new Set(excludeIds);

  for (const difficulty of ['easy', 'medium', 'hard'] as Difficulty[]) {
    const ratio = mix[difficulty];
    if (ratio <= 0) continue;
    const need = Math.max(1, Math.round(count * ratio));
    const batch = await pickRandomQuestions(
      prisma,
      { ...baseWhere, difficulty },
      need,
      [...usedIds],
    );
    for (const q of batch) {
      if (picked.length >= count) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
  }

  if (picked.length < count) {
    const extra = await pickRandomQuestions(
      prisma,
      baseWhere,
      count - picked.length,
      [...usedIds],
    );
    for (const q of extra) {
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
  }

  return shuffle(picked).slice(0, count);
}

export async function recordUserAnswer(
  prisma: PrismaClient,
  userId: string,
  questionId: string,
  isCorrect: boolean,
): Promise<void> {
  await prisma.userAnsweredQuestion.upsert({
    where: { userId_questionId: { userId, questionId } },
    create: { userId, questionId, isCorrect },
    update: { isCorrect, answeredAt: new Date() },
  });
}

export async function getAnsweredQuestionIds(
  prisma: PrismaClient,
  userId: string,
): Promise<string[]> {
  const rows = await prisma.userAnsweredQuestion.findMany({
    where: { userId },
    select: { questionId: true },
  });
  return rows.map((r) => r.questionId);
}

export async function getRecentlySeenQuestionIds(
  prisma: PrismaClient,
  userId: string,
  limit = 500,
): Promise<string[]> {
  const answered = await getAnsweredQuestionIds(prisma, userId);
  if (answered.length >= limit) {
    return answered.slice(0, limit);
  }

  // Arcade runs hold generated arithmetic, not question-bank ids, and a player
  // on a streak would otherwise push every real session out of this window.
  const sessions = await prisma.gameSession.findMany({
    where: { userId, sessionType: { not: QUICK_MATHS_SESSION_TYPE } },
    orderBy: { startedAt: 'desc' },
    take: 25,
    select: { answers: true },
  });

  const ids = [...answered];
  const seen = new Set(answered);

  // GameSession.answers is untyped JSON shared by every session type, so only
  // trust values that actually look like question ids. A malformed entry used
  // to reach Prisma as `undefined` and blow up the whole query.
  const add = (id: unknown) => {
    if (typeof id !== 'string' || id.length === 0 || seen.has(id)) return;
    ids.push(id);
    seen.add(id);
  };

  for (const session of sessions) {
    const state = session.answers as {
      questionIds?: unknown[];
      responses?: unknown[];
    } | null;
    if (!state) continue;

    for (const id of state.questionIds ?? []) add(id);
    for (const r of state.responses ?? []) {
      if (r && typeof r === 'object') add((r as { questionId?: unknown }).questionId);
    }
    if (ids.length >= limit) break;
  }

  return ids.slice(0, limit);
}
