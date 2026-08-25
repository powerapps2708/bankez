import type { PrismaClient } from '@prisma/client';

interface WeaknessCheckInput {
  userId: string;
  topicSlug: string;
  topicName: string;
  attemptedCount: number;
  masteryPct: number | null;
  sessionWrongCount: number;
}

export async function countActiveQuests(prisma: PrismaClient, userId: string): Promise<number> {
  return prisma.userQuest.count({
    where: {
      userId,
      status: { in: ['discovered', 'in_progress'] },
      type: { not: 'daily' },
    },
  });
}

export async function hasActiveWeaknessQuest(
  prisma: PrismaClient,
  userId: string,
  topicSlug: string,
): Promise<boolean> {
  const existing = await prisma.userQuest.findFirst({
    where: {
      userId,
      topicSlug,
      type: 'weakness',
      status: { in: ['discovered', 'in_progress'] },
    },
  });
  return Boolean(existing);
}

export async function recentWeaknessQuestCompleted(
  prisma: PrismaClient,
  userId: string,
  topicSlug: string,
): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = await prisma.userQuest.findFirst({
    where: {
      userId,
      topicSlug,
      type: 'weakness',
      status: 'completed',
      completedAt: { gte: since },
    },
  });
  return Boolean(recent);
}

export function shouldTriggerWeaknessQuest(input: WeaknessCheckInput): boolean {
  const mastery = input.masteryPct ?? 0;

  const standardTrigger =
    input.attemptedCount >= 5 &&
    mastery < 55 &&
    input.sessionWrongCount >= 1;

  const immediateTrigger =
    input.sessionWrongCount >= 3 && input.attemptedCount >= 3;

  return standardTrigger || immediateTrigger;
}

export async function createWeaknessQuest(
  prisma: PrismaClient,
  input: WeaknessCheckInput,
): Promise<{ id: string; title: string } | null> {
  if (input.attemptedCount < 3 && input.sessionWrongCount < 3) return null;
  if (!(shouldTriggerWeaknessQuest(input))) return null;

  if (await hasActiveWeaknessQuest(prisma, input.userId, input.topicSlug)) return null;
  if (await recentWeaknessQuestCompleted(prisma, input.userId, input.topicSlug)) return null;
  if ((await countActiveQuests(prisma, input.userId)) >= 3) return null;

  const title = `${input.topicName.toUpperCase()} VAULT`;
  const quest = await prisma.userQuest.create({
    data: {
      userId: input.userId,
      type: 'weakness',
      title,
      status: 'discovered',
      topicSlug: input.topicSlug,
      progress: { answered: 0, total: 5 },
    },
  });

  return { id: quest.id, title: quest.title };
}
