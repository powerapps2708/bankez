import type { FastifyPluginAsync } from 'fastify';
import { OnboardingSchema } from '@wonderrank/shared-schemas';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { getBearerToken, requireAuth, signToken, verifyToken } from '../../lib/auth.js';
import { ensureUserLevel, awardEconomy } from '../../services/economy.service.js';
import { ensureUserShortId } from '../../lib/shortId.js';

const GAME_ENTRY_COINS = 100;
const GAME_ENTRY_XP = 50;

const DevLoginSchema = z.object({
  displayName: z.string().min(2).max(32),
  phone: z.string().optional(),
});

const EmailLoginSchema = z.object({
  email: z.string().email().max(120),
  displayName: z.string().min(2).max(32).optional(),
});

const GuestLoginSchema = z.object({
  deviceId: z.string().min(8).max(80),
  displayName: z.string().min(2).max(32).optional(),
});

function userPayload(user: {
  id: string;
  displayName: string;
  email: string | null;
  shortId?: string | null;
  targetExam: string | null;
  focusSubjects: unknown;
  character: unknown;
  worldSettings: unknown;
}) {
  const settings = (user.worldSettings as { guest?: boolean } | null) ?? null;
  return {
    id: user.id,
    shortId: user.shortId ?? undefined,
    displayName: user.displayName,
    email: user.email ?? undefined,
    isGuest: Boolean(settings?.guest) && !user.email,
    targetExam: user.targetExam ?? undefined,
    focusSubjects: (user.focusSubjects as string[] | null) ?? undefined,
    onboardingComplete: Boolean(user.character),
  };
}

async function withShortId<T extends { id: string; shortId?: string | null }>(user: T) {
  const shortId = user.shortId ?? (await ensureUserShortId(user.id));
  return { ...user, shortId };
}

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

      user = await withShortId(user);
      const token = signToken({ sub: user.id, displayName: user.displayName });

      return reply.send({
        success: true,
        data: {
          accessToken: token,
          user: userPayload(user),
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

  /** Email login — cloud account; progress syncs across devices. */
  app.post('/email-login', async (request, reply) => {
    const body = EmailLoginSchema.parse(request.body);
    const email = body.email.trim().toLowerCase();
    const displayName =
      body.displayName?.trim() ||
      email.split('@')[0]?.replace(/[._-]+/g, ' ').slice(0, 32) ||
      'Explorer';

    try {
      let user = await prisma.user.findUnique({
        where: { email },
        include: { character: true },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            email,
            displayName: displayName.length >= 2 ? displayName : 'Explorer',
            worldSettings: { guest: false },
          },
          include: { character: true },
        });
        await ensureUserLevel(prisma, user.id);
      } else if (body.displayName?.trim() && body.displayName.trim() !== user.displayName) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { displayName: body.displayName.trim(), worldSettings: { guest: false } },
          include: { character: true },
        });
      }

      user = await withShortId(user);
      const token = signToken({ sub: user.id, displayName: user.displayName });
      return reply.send({
        success: true,
        data: { accessToken: token, user: userPayload({ ...user, email }) },
      });
    } catch (err) {
      request.log.error(err);
      return reply.status(503).send({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database not ready.',
          retryable: true,
        },
      });
    }
  });

  /** Guest login — device-bound; Wonderland stays local-only (no cloud sync). */
  app.post('/guest-login', async (request, reply) => {
    const body = GuestLoginSchema.parse(request.body);
    const deviceKey = `guest:${body.deviceId}`;
    const displayName = body.displayName?.trim() || 'Guest';

    try {
      // Store device id in phone field (unique) — guests have no email
      let user = await prisma.user.findUnique({
        where: { phone: deviceKey },
        include: { character: true },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            phone: deviceKey,
            displayName,
            worldSettings: { guest: true },
          },
          include: { character: true },
        });
        await ensureUserLevel(prisma, user.id);
      }

      user = await withShortId(user);
      const token = signToken({ sub: user.id, displayName: user.displayName });
      return reply.send({
        success: true,
        data: {
          accessToken: token,
          user: { ...userPayload(user), isGuest: true, email: undefined },
        },
      });
    } catch (err) {
      request.log.error(err);
      return reply.status(503).send({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database not ready.',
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

      const withId = await withShortId(user);
      return reply.send({
        success: true,
        data: {
          ...userPayload(withId),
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
