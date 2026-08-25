import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  pickSpinSegment,
  spinSegmentIndex,
  spinSegmentsForClient,
  SPIN_WHEEL_SEGMENTS,
} from '../../engines/spin.engine.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { awardEconomy, getPlayerSummary } from '../../services/economy.service.js';

function istDateString(d = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function istDayStart(d = new Date()): Date {
  return new Date(`${istDateString(d)}T00:00:00+05:30`);
}

function istNextDayStart(d = new Date()): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + 1);
  return istDayStart(next);
}

async function findTodaySpin(userId: string) {
  const dayStart = istDayStart();
  return prisma.spinWheelSpin.findFirst({
    where: { userId, spunAt: { gte: dayStart } },
    orderBy: { spunAt: 'desc' },
  });
}

export const rewardsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/rewards/spin/status', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const todaySpin = await findTodaySpin(auth.sub);

    return reply.send({
      success: true,
      data: {
        canSpin: !todaySpin,
        lastSpinAt: todaySpin?.spunAt.toISOString() ?? null,
        nextResetAt: istNextDayStart().toISOString(),
        segments: spinSegmentsForClient(),
        lastReward: todaySpin
          ? {
              segmentId: todaySpin.segmentId,
              rewardType: todaySpin.rewardType,
              rewardValue: todaySpin.rewardValue,
              cosmeticAssetKey: todaySpin.cosmeticAssetKey ?? undefined,
            }
          : null,
      },
    });
  });

  app.post('/rewards/spin', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const existing = await findTodaySpin(auth.sub);
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: {
          code: 'ALREADY_SPUN',
          message: 'You already used your free spin today. Come back tomorrow!',
          details: {
            lastSpinAt: existing.spunAt.toISOString(),
            nextResetAt: istNextDayStart().toISOString(),
          },
        },
      });
    }

    const sparkle = await prisma.cosmetic.findFirst({
      where: { assetKey: 'effect-sparkle', isActive: true },
    });
    let excludeCosmetic = false;
    if (sparkle) {
      const owned = await prisma.userInventory.findUnique({
        where: { userId_cosmeticId: { userId: auth.sub, cosmeticId: sparkle.id } },
      });
      excludeCosmetic = Boolean(owned);
    } else {
      excludeCosmetic = true;
    }

    const segment = pickSpinSegment({ excludeCosmetic });
    const segmentIndex = spinSegmentIndex(segment.id);

    const spinRecord = await prisma.spinWheelSpin.create({
      data: {
        userId: auth.sub,
        segmentId: segment.id,
        rewardType: segment.rewardType,
        rewardValue: segment.rewardValue,
        cosmeticAssetKey: segment.cosmeticAssetKey ?? null,
      },
    });

    if (segment.rewardType === 'coins' && segment.rewardValue > 0) {
      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: segment.rewardValue,
        xp: 0,
        source: 'spin_wheel',
        referenceId: spinRecord.id,
        idempotencyKey: idempotencyKey ? `${idempotencyKey}:coins` : undefined,
      });
    } else if (segment.rewardType === 'xp' && segment.rewardValue > 0) {
      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: 0,
        xp: segment.rewardValue,
        source: 'spin_wheel',
        referenceId: spinRecord.id,
        idempotencyKey: idempotencyKey ? `${idempotencyKey}:xp` : undefined,
      });
    } else if (segment.rewardType === 'cosmetic' && sparkle) {
      await prisma.userInventory.upsert({
        where: { userId_cosmeticId: { userId: auth.sub, cosmeticId: sparkle.id } },
        create: { userId: auth.sub, cosmeticId: sparkle.id },
        update: {},
      });
    }

    const player = await getPlayerSummary(prisma, auth.sub);

    const responseBody = {
      success: true,
      data: {
        segmentId: segment.id,
        segmentIndex,
        label: segment.label,
        rewardType: segment.rewardType,
        rewardValue: segment.rewardValue,
        cosmeticAssetKey: segment.cosmeticAssetKey,
        spunAt: spinRecord.spunAt.toISOString(),
        coinsRemaining: player.coins,
        player,
        segments: SPIN_WHEEL_SEGMENTS.map(({ id, label, color, rewardType }) => ({
          id,
          label,
          color,
          rewardType,
        })),
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });
};
