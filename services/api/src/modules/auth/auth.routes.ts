import type { FastifyPluginAsync } from 'fastify';
import { OnboardingSchema } from '@bankez/shared-schemas';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { getBearerToken, requireAuth, signToken, verifyToken } from '../../lib/auth.js';
import { ensureUserLevel, awardEconomy } from '../../services/economy.service.js';

const GAME_ENTRY_COINS = 100;
const GAME_ENTRY_XP = 50;

const DevLoginSchema = z.object({
  displayName: z.string().min(2).max(32),
  phone: z.string().optional(),
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post('/dev-login', async (request, reply) => {
    const body = DevLoginSchema.parse(request.body);

    try {
      let user = body.phone
        ? await prisma.user.findUnique({ where: { phone: body.phone }, include: { character: true } })
        : await prisma.user.findFirst({ where: { displayName: body.displayName }, include: { character: true } });

      if (!user) {
        user = await prisma.user.create({
          data: {
            displayName: body.displayName,
            phone: body.phone,
          },
          include: { character: true },
        });
        await ensureUserLevel(prisma, user.id);
      }

      const token = signToken({ sub: user.id, displayName: user.displayName });

      return reply.send({
        success: true,
        data: {
          accessToken: token,
          user: {
            id: user.id,
            displayName: user.displayName,
            targetExam: user.targetExam ?? undefined,
            focusSubjects: (user.focusSubjects as string[] | null) ?? undefined,
            onboardingComplete: Boolean(user.character),
          },
        },
      });
    } catch (err) {
      request.log.error(err);
      return reply.status(503).send({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database not ready. Run: npm run docker:up && npm run api:db:migrate',
          retryable: true,
        },
      });
    }
  });

  app.post('/onboarding', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = OnboardingSchema.parse(request.body);
    const userId = auth.sub;

    const existingCharacter = await prisma.character.findUnique({ where: { userId } });
    const isFirstEntry = !existingCharacter;

    const [face, hair, outfit] = await Promise.all([
      prisma.cosmetic.findFirst({ where: { assetKey: body.character.faceId } }),
      prisma.cosmetic.findFirst({ where: { assetKey: body.character.hairId } }),
      prisma.cosmetic.findFirst({ where: { assetKey: body.character.outfitId } }),
    ]);

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          displayName: body.displayName,
          targetExam: body.targetExam,
          focusSubjects: body.focusSubjects,
        },
      });

      await tx.character.upsert({
        where: { userId },
        create: {
          userId,
          faceConfig: { faceId: body.character.faceId },
          hairId: body.character.hairId,
          outfitId: body.character.outfitId,
        },
        update: {
          faceConfig: { faceId: body.character.faceId },
          hairId: body.character.hairId,
          outfitId: body.character.outfitId,
        },
      });

      for (const cosmetic of [face, hair, outfit].filter(Boolean)) {
        await tx.userInventory.upsert({
          where: {
            userId_cosmeticId: { userId, cosmeticId: cosmetic!.id },
          },
          create: { userId, cosmeticId: cosmetic!.id },
          update: {},
        });
      }

      return updated;
    });

    if (isFirstEntry) {
      await awardEconomy(prisma, {
        userId,
        coins: GAME_ENTRY_COINS,
        xp: GAME_ENTRY_XP,
        source: 'game_entry_reward',
        referenceId: userId,
      });
    }

    return reply.send({
      success: true,
      data: {
        id: user.id,
        displayName: user.displayName,
        targetExam: user.targetExam,
        focusSubjects: user.focusSubjects,
        onboardingComplete: true,
        entryReward: isFirstEntry
          ? {
              label: 'Game Entry Reward',
              type: 'game_entry',
              coins: GAME_ENTRY_COINS,
              xp: GAME_ENTRY_XP,
            }
          : null,
      },
    });
  });

  app.get('/me', async (request, reply) => {
    const token = getBearerToken(request);
    if (!token) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Missing token' },
      });
    }

    try {
      const payload = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        include: { character: true },
      });

      if (!user) {
        return reply.status(404).send({
          success: false,
          error: { code: 'NOT_FOUND', message: 'User not found' },
        });
      }

      return reply.send({
        success: true,
        data: {
          id: user.id,
          displayName: user.displayName,
          targetExam: user.targetExam ?? undefined,
          focusSubjects: (user.focusSubjects as string[] | null) ?? undefined,
          onboardingComplete: Boolean(user.character),
          character: user.character
            ? {
                faceId: (user.character.faceConfig as { faceId?: string }).faceId,
                hairId: user.character.hairId,
                outfitId: user.character.outfitId,
              }
            : undefined,
        },
      });
    } catch {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Invalid token' },
      });
    }
  });
};
