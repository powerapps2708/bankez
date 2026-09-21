import type { PrismaClient } from '@prisma/client';

/**
 * Mastery answers "how well am I doing at this *now*", not "what is my lifetime
 * average". A plain correct/attempted ratio can never recover: someone who
 * struggled through their first thirty questions stays stuck in the twenties
 * even after a flawless session, which reads as though practice did nothing.
 *
 * So the first few attempts use the raw ratio (honest while there is little
 * data), and after that every answer nudges the score toward 100 or 0. A run of
 * correct answers visibly pulls a weak topic back up.
 */
const EMA_ALPHA = 0.18;
const RATIO_PHASE_ATTEMPTS = 5;

/** At or above this, a topic counts as mastered and stops being suggested. */
export const MASTERY_TARGET = 80;

function nextMastery(
  previous: number | null,
  attempts: number,
  correctCount: number,
  isCorrect: boolean,
): number {
  if (previous === null || attempts <= RATIO_PHASE_ATTEMPTS) {
    return Math.round((correctCount / attempts) * 100);
  }
  const target = isCorrect ? 100 : 0;
  return Math.round(previous + EMA_ALPHA * (target - previous));
}

/**
 * How many correct answers in a row it takes to get from here to mastered.
 * Inverse of the EMA step above, so the number the user is shown is the number
 * they actually need.
 */
export function correctAnswersToMastery(current: number): number {
  if (current >= MASTERY_TARGET) return 0;
  const gap = 100 - current;
  const targetGap = 100 - MASTERY_TARGET;
  return Math.max(1, Math.ceil(Math.log(targetGap / gap) / Math.log(1 - EMA_ALPHA)));
}

export async function updateMasteryForTopic(
  prisma: PrismaClient,
  userId: string,
  topicSlug: string,
  subject: string,
  isCorrect: boolean,
) {
  const skillNode = await prisma.skillNode.findUnique({
    where: { subject_slug: { subject, slug: topicSlug } },
  });

  if (!skillNode) return null;

  const existing = await prisma.skillMastery.findUnique({
    where: { userId_skillNodeId: { userId, skillNodeId: skillNode.id } },
  });

  const questionsSolved = (existing?.questionsSolved ?? 0) + 1;
  const correctCount = (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0);
  const masteryPct = nextMastery(
    existing ? existing.masteryPct : null,
    questionsSolved,
    correctCount,
    isCorrect,
  );

  await prisma.skillMastery.upsert({
    where: { userId_skillNodeId: { userId, skillNodeId: skillNode.id } },
    create: {
      userId,
      skillNodeId: skillNode.id,
      questionsSolved,
      correctCount,
      masteryPct,
    },
    update: {
      questionsSolved,
      correctCount,
      masteryPct,
    },
  });

  return {
    topicSlug,
    topicName: skillNode.name,
    attemptedCount: questionsSolved,
    masteryPct,
    correctCount,
  };
}

export async function getSkillsToLevelUp(prisma: PrismaClient, userId: string, limit = 3) {
  // Only suggest topics this user actually answered in Practice — never exam bleed.
  const practiceSessions = await prisma.gameSession.findMany({
    where: { userId, sessionType: 'practice' },
    select: { answers: true },
  });
  const answeredIds = new Set<string>();
  for (const session of practiceSessions) {
    const state = session.answers as { responses?: Array<{ questionId: string }> } | null;
    for (const r of state?.responses ?? []) {
      if (r.questionId) answeredIds.add(r.questionId);
    }
  }
  if (answeredIds.size === 0) return [];

  const qs = await prisma.question.findMany({
    where: { id: { in: [...answeredIds] } },
    select: { topic: true, subject: true },
  });
  const practicedKeys = new Set(qs.map((q) => `${q.subject}::${q.topic}`));

  const rows = await prisma.skillMastery.findMany({
    where: {
      userId,
      questionsSolved: { gte: 3 },
      masteryPct: { lt: MASTERY_TARGET },
    },
    include: { skillNode: true },
    orderBy: { masteryPct: 'asc' },
    take: Math.max(limit * 4, 12),
  });

  return rows
    .filter((row) => practicedKeys.has(`${row.skillNode.subject}::${row.skillNode.slug}`))
    .slice(0, limit)
    .map((row) => {
      const mastery = Math.floor(row.masteryPct);
      return {
        topic: row.skillNode.slug,
        name: row.skillNode.name,
        subject: row.skillNode.subject,
        mastery,
        masteryTarget: MASTERY_TARGET,
        correctAnswersToMastery: correctAnswersToMastery(mastery),
      };
    });
}
