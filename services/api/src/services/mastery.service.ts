import type { PrismaClient } from '@prisma/client';
import { calculateMastery } from '../engines/economy.engine.js';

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
  const masteryPct = calculateMastery(correctCount, questionsSolved) ?? 0;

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
  const rows = await prisma.skillMastery.findMany({
    where: {
      userId,
      questionsSolved: { gte: 3 },
      masteryPct: { lt: 55 },
    },
    include: { skillNode: true },
    orderBy: { masteryPct: 'asc' },
    take: limit,
  });

  return rows.map((row) => ({
    topic: row.skillNode.slug,
    mastery: Math.floor(row.masteryPct),
  }));
}
