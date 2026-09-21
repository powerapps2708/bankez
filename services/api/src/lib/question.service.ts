import crypto from 'node:crypto';
import type { Prisma, Question } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { Difficulty } from '@wonderrank/shared-types';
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
  const fresh = await prisma.question.findMany({
    where: {
      ...where,
      isActive: true,
      status: 'validated',
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
  });

  const picked = shuffle(fresh).slice(0, Math.min(count, fresh.length));
  if (picked.length >= count) return picked;

  // The learner has already seen every matching row. Recycle rather than fail
  // the session — a repeated question is better than "no questions available".
  const used = new Set(picked.map((q) => q.id));
  const recycled = await prisma.question.findMany({
    where: {
      ...where,
      isActive: true,
      status: 'validated',
      ...(used.size > 0 ? { id: { notIn: [...used] } } : {}),
    },
  });
  picked.push(...shuffle(recycled).slice(0, count - picked.length));
  return picked;
}

/**
 * Pick questions for a session, loosening filters until the bank actually
 * returns something. Difficulty is dropped first, then topic, then subject,
 * so a hard-only topic or a stale slug never leaves the learner stuck.
 */
export async function pickQuestionsRelaxed(
  prisma: PrismaClient,
  filters: {
    subject?: string;
    topic?: string;
    difficulty?: string | { in: string[] };
  },
  count: number,
  excludeIds: string[] = [],
): Promise<Question[]> {
  const attempts: Prisma.QuestionWhereInput[] = [];
  const push = (where: Prisma.QuestionWhereInput) => {
    attempts.push(where);
  };

  if (filters.subject || filters.topic || filters.difficulty) {
    push({
      ...(filters.subject ? { subject: filters.subject } : {}),
      ...(filters.topic ? { topic: filters.topic } : {}),
      ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
    });
  }
  if (filters.difficulty && (filters.subject || filters.topic)) {
    push({
      ...(filters.subject ? { subject: filters.subject } : {}),
      ...(filters.topic ? { topic: filters.topic } : {}),
    });
  }
  if (filters.topic && filters.subject) {
    push({ subject: filters.subject });
  }
  push({});

  const seen = new Set<string>();
  for (const where of attempts) {
    const key = JSON.stringify(where);
    if (seen.has(key)) continue;
    seen.add(key);
    const picked = await pickRandomQuestions(prisma, where, count, excludeIds);
    if (picked.length > 0) return picked;
  }
  return [];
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

function istDateString(d = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

/** Creates today's daily mission and fills it if the seed window missed this date. */
export async function ensureTodayDailyMission(prisma: PrismaClient) {
  const today = new Date(istDateString());
  let mission = await prisma.dailyMission.findFirst({
    where: { scheduledDate: today },
  });

  if (!mission) {
    mission = await prisma.dailyMission.create({
      data: {
        scheduledDate: today,
        title: 'CRACK 10 PYQs',
        questionCount: 10,
        rewards: { coins: 100, xp: 120 },
        isPublished: true,
      },
    });
  } else if (!mission.isPublished) {
    mission = await prisma.dailyMission.update({
      where: { id: mission.id },
      data: { isPublished: true },
    });
  }

  const linked = await prisma.dailyMissionQuestion.count({ where: { missionId: mission.id } });
  if (linked === 0) {
    const questions = await pickQuestionsRelaxed(prisma, {}, mission.questionCount);
    for (let i = 0; i < questions.length; i++) {
      await prisma.dailyMissionQuestion.create({
        data: { missionId: mission.id, questionId: questions[i].id, sortOrder: i + 1 },
      });
    }
  }

  return mission;
}
