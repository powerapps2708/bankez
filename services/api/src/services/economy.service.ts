import type { PrismaClient } from '@prisma/client';
import { calculateLevelFromXp } from '../engines/economy.engine.js';

export async function ensureUserLevel(prisma: PrismaClient, userId: string) {
  return prisma.userLevel.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function awardEconomy(
  prisma: PrismaClient,
  params: {
    userId: string;
    coins: number;
    xp: number;
    source: string;
    referenceId?: string;
    idempotencyKey?: string;
  },
) {
  if (params.coins === 0 && params.xp === 0) return;

  await prisma.$transaction(async (tx) => {
    const levelRow = await tx.userLevel.upsert({
      where: { userId: params.userId },
      create: { userId: params.userId },
      update: {},
    });

    const newTotalXp = levelRow.totalXp + params.xp;
    const { level } = calculateLevelFromXp(newTotalXp);

    await tx.userLevel.update({
      where: { userId: params.userId },
      data: {
        totalXp: newTotalXp,
        currentLevel: level,
        coinBalance: levelRow.coinBalance + params.coins,
      },
    });

    if (params.coins !== 0 || params.xp !== 0) {
      await tx.currencyLedger.create({
        data: {
          userId: params.userId,
          amount: params.coins,
          source: params.source,
          referenceId: params.referenceId,
          idempotencyKey: params.idempotencyKey,
          metadata: params.xp > 0 ? { xp: params.xp } : undefined,
        },
      });
    }
  });
}

export async function getPlayerSummary(prisma: PrismaClient, userId: string) {
  const level = await ensureUserLevel(prisma, userId);
  const { xpInLevel, xpToNext } = calculateLevelFromXp(level.totalXp);

  return {
    level: level.currentLevel,
    xp: xpInLevel,
    xpToNext,
    coins: level.coinBalance,
    streak: level.currentStreak,
  };
}

export async function spendCoins(
  prisma: PrismaClient,
  params: {
    userId: string;
    amount: number;
    source: string;
    referenceId?: string;
    idempotencyKey?: string;
  },
): Promise<{ success: boolean; balance: number; error?: string }> {
  if (params.amount <= 0) {
    return { success: false, balance: 0, error: 'Invalid amount' };
  }

  return prisma.$transaction(async (tx) => {
    const levelRow = await tx.userLevel.upsert({
      where: { userId: params.userId },
      create: { userId: params.userId },
      update: {},
    });

    if (levelRow.coinBalance < params.amount) {
      return { success: false, balance: levelRow.coinBalance, error: 'Insufficient coins' };
    }

    const newBalance = levelRow.coinBalance - params.amount;
    await tx.userLevel.update({
      where: { userId: params.userId },
      data: { coinBalance: newBalance },
    });

    await tx.currencyLedger.create({
      data: {
        userId: params.userId,
        amount: -params.amount,
        source: params.source,
        referenceId: params.referenceId,
        idempotencyKey: params.idempotencyKey,
      },
    });

    return { success: true, balance: newBalance };
  });
}
