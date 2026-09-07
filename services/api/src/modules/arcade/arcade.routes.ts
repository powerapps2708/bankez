import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { awardEconomy, getPlayerSummary } from '../../services/economy.service.js';
import {
  coinsForQuickMathsRun,
  generateQuickMathsRun,
  QUICK_MATHS_COINS_PER_CORRECT,
  QUICK_MATHS_DURATION_SECONDS,
  QUICK_MATHS_MAX_RUN_AGE_MS,
  QUICK_MATHS_QUESTION_COUNT,
  QUICK_MATHS_SESSION_TYPE,
  scoreQuickMathsRun,
  toClientQuestions,
  type QuickMathsQuestion,
  type QuickMathsScore,
} from '../../engines/arcade.engine.js';

const SESSION_TYPE = QUICK_MATHS_SESSION_TYPE;
const COIN_SOURCE = 'quick_maths';

const SubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        index: z.number().int().min(0).max(QUICK_MATHS_QUESTION_COUNT - 1),
        selected: z.number().int().min(-1).max(3),
        ms: z.number().int().min(0).max(60_000),
      }),
    )
    .max(QUICK_MATHS_QUESTION_COUNT),
});

function istDateString(d = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function istDayStart(d = new Date()): Date {
  return new Date(`${istDateString(d)}T00:00:00+05:30`);
}

async function coinsEarnedToday(userId: string): Promise<number> {
  const rows = await prisma.currencyLedger.aggregate({
    where: { userId, source: COIN_SOURCE, createdAt: { gte: istDayStart() } },
    _sum: { amount: true },
  });
  return rows._sum.amount ?? 0;
}

async function bestScore(userId: string): Promise<number> {
  const best = await prisma.gameSession.findFirst({
    where: { userId, sessionType: SESSION_TYPE, completedAt: { not: null } },
    orderBy: { maxCombo: 'desc' },
    select: { maxCombo: true },
  });
  return best?.maxCombo ?? 0;
}

async function playsToday(userId: string): Promise<number> {
  return prisma.gameSession.count({
    where: {
      userId,
      sessionType: SESSION_TYPE,
      completedAt: { not: null, gte: istDayStart() },
    },
  });
}

export const arcadeRoutes: FastifyPluginAsync = async (app) => {
  app.get('/arcade/quick-maths/status', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const [best, plays, earnedToday] = await Promise.all([
      bestScore(auth.sub),
      playsToday(auth.sub),
      coinsEarnedToday(auth.sub),
    ]);

    return reply.send({
      success: true,
      data: {
        bestScore: best,
        playsToday: plays,
        coinsEarnedToday: earnedToday,
        coinsPerCorrect: QUICK_MATHS_COINS_PER_CORRECT,
        durationSeconds: QUICK_MATHS_DURATION_SECONDS,
      },
    });
  });

  app.post('/arcade/quick-maths/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const questions = generateQuickMathsRun();

    const run = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: SESSION_TYPE,
        answers: { questions } as unknown as object,
      },
    });

    return reply.send({
      success: true,
      data: {
        runId: run.id,
        durationSeconds: QUICK_MATHS_DURATION_SECONDS,
        coinsPerCorrect: QUICK_MATHS_COINS_PER_CORRECT,
        questions: toClientQuestions(questions),
      },
    });
  });

  app.post<{ Params: { runId: string } }>(
    '/arcade/quick-maths/:runId/submit',
    async (request, reply) => {
      const auth = requireAuth(request, reply);
      if (!auth) return;

      const idempotencyKey = getIdempotencyKey(request);
      if (idempotencyKey) {
        const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
        if (cached) return reply.send(cached);
      }

      const parsed = SubmitSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: { code: 'INVALID_BODY', message: 'Those answers could not be read' },
        });
      }
      const body = parsed.data;

      const run = await prisma.gameSession.findUnique({
        where: { id: request.params.runId },
      });

      if (!run || run.userId !== auth.sub || run.sessionType !== SESSION_TYPE) {
        return reply.status(404).send({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Run not found' },
        });
      }

      // A retry after a dropped response replays the stored score rather than
      // failing, so a flaky network never costs a player their run.
      if (run.completedAt) {
        const previous = (run.answers as { result?: QuickMathsScore } | null)?.result;
        if (!previous) {
          return reply.status(409).send({
            success: false,
            error: { code: 'ALREADY_SUBMITTED', message: 'This run was already scored' },
          });
        }

        const [best, player] = await Promise.all([
          bestScore(auth.sub),
          getPlayerSummary(prisma, auth.sub),
        ]);

        return reply.send({
          success: true,
          data: {
            ...previous,
            coinsEarned: run.coinsEarned,
            bestScore: best,
            isNewBest: previous.score >= best && previous.score > 0,
            player,
          },
        });
      }

      if (Date.now() - run.startedAt.getTime() > QUICK_MATHS_MAX_RUN_AGE_MS) {
        await prisma.gameSession.update({
          where: { id: run.id },
          data: { completedAt: new Date() },
        });
        return reply.status(410).send({
          success: false,
          error: { code: 'RUN_EXPIRED', message: 'That run took too long. Start a new one.' },
        });
      }

      const stored = run.answers as { questions?: QuickMathsQuestion[] } | null;
      const questions = stored?.questions;
      if (!questions?.length) {
        return reply.status(500).send({
          success: false,
          error: { code: 'RUN_CORRUPT', message: 'Run data is unreadable' },
        });
      }

      const result = scoreQuickMathsRun(questions, body.answers);
      const coins = coinsForQuickMathsRun(result.correct);

      // Read before saving, otherwise this run is its own previous best and
      // every score — including a tie — would be announced as a new record.
      const previousBest = await bestScore(auth.sub);

      await prisma.gameSession.update({
        where: { id: run.id },
        data: {
          completedAt: new Date(),
          coinsEarned: coins,
          // Reused as the run's score so leaderboards need no migration.
          maxCombo: result.score,
          // Deliberately not called "responses": that key is read elsewhere as
          // a list of `{ questionId }` for question de-duplication.
          answers: {
            questions,
            plays: body.answers,
            result,
          } as unknown as object,
        },
      });

      if (coins > 0) {
        await awardEconomy(prisma, {
          userId: auth.sub,
          coins,
          xp: 0,
          source: COIN_SOURCE,
          referenceId: run.id,
          idempotencyKey: idempotencyKey ? `${idempotencyKey}:coins` : undefined,
        });
      }

      const player = await getPlayerSummary(prisma, auth.sub);

      const responseBody = {
        success: true,
        data: {
          ...result,
          coinsEarned: coins,
          bestScore: Math.max(previousBest, result.score),
          isNewBest: result.score > previousBest,
          player,
        },
      };

      if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
      return reply.send(responseBody);
    },
  );
};
