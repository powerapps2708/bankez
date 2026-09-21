import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  applyAnswerToGameState,
  evaluateLevelPass,
  GAME_MODE_CONFIGS,
  initialGameState,
  isGameSessionEnded,
  type GameModeSlug,
  type GameSessionGameState,
  type LevelPassCriteria,
} from '../../engines/game-mode.engine.js';
import {
  calculateAnswerReward,
} from '../../engines/economy.engine.js';
import { awardEconomy } from '../../services/economy.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { getRecentlySeenQuestionIds, pickQuestionsForLevel, pickQuestionsRelaxed, pickRandomQuestions, recordUserAnswer, stripQuestionForClient } from '../../lib/question.service.js';
import type { Difficulty } from '@wonderrank/shared-types';

interface SessionState {
  sessionType: string;
  questionIds: string[];
  responses: Array<{
    questionId: string;
    selectedOption: number;
    isCorrect: boolean;
    coinsEarned: number;
    xpEarned: number;
  }>;
  combo: number;
  topicWrongCounts: Record<string, number>;
  finalized: boolean;
  gameState?: GameSessionGameState;
}

async function getPlayerLevel(userId: string): Promise<number> {
  const row = await prisma.userLevel.findUnique({ where: { userId } });
  return row?.currentLevel ?? 1;
}

async function resolveLevelStatuses(userId: string, worlds: Array<{ id: string; levels: Array<{ id: string; levelNumber: number }> }>) {
  const progress = await prisma.userLevelProgress.findMany({ where: { userId } });
  const progressMap = new Map(progress.map((p) => [p.levelId, p]));

  const result: Record<string, 'completed' | 'current' | 'locked'> = {};
  let foundCurrent = false;

  for (const world of worlds) {
    const sorted = [...world.levels].sort((a, b) => a.levelNumber - b.levelNumber);
    for (let i = 0; i < sorted.length; i++) {
      const level = sorted[i];
      const prog = progressMap.get(level.id);
      if (prog?.status === 'completed') {
        result[level.id] = 'completed';
        continue;
      }
      const prev = sorted[i - 1];
      const prevDone = !prev || progressMap.get(prev.id)?.status === 'completed';
      if (!foundCurrent && prevDone) {
        result[level.id] = 'current';
        foundCurrent = true;
      } else {
        result[level.id] = 'locked';
      }
    }
  }

  // First level always current if nothing started
  if (!foundCurrent && worlds[0]?.levels[0]) {
    result[worlds[0].levels[0].id] = 'current';
  }

  return result;
}

export const worldsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/worlds/map', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const playerLevel = await getPlayerLevel(auth.sub);

    const worlds = await prisma.world.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        levels: { orderBy: { levelNumber: 'asc' } },
      },
    });

    const statusMap = await resolveLevelStatuses(
      auth.sub,
      worlds.map((w) => ({ id: w.id, levels: w.levels.map((l) => ({ id: l.id, levelNumber: l.levelNumber })) })),
    );

    const currentLevelId =
      Object.entries(statusMap).find(([, s]) => s === 'current')?.[0] ?? null;

    return reply.send({
      success: true,
      data: {
        playerLevel,
        currentLevelId,
        worlds: worlds.map((world) => {
          const worldUnlocked = playerLevel >= world.unlockPlayerLevel;
          return {
          id: world.id,
          slug: world.slug,
          name: world.name,
          sortOrder: world.sortOrder,
          unlockPlayerLevel: world.unlockPlayerLevel,
          themeAssetKey: world.themeAssetKey,
          unlocked: worldUnlocked,
          levels: world.levels.map((level) => {
            const rewards = (level.rewards ?? { coins: 0, xp: 0 }) as { coins: number; xp: number };
            const modeSlug = (level.gameModeSlug ?? 'standard') as GameModeSlug;
            const baseStatus = statusMap[level.id] ?? 'locked';
            const status = worldUnlocked ? baseStatus : 'locked';
            return {
              id: level.id,
              levelNumber: level.levelNumber,
              title: level.title,
              type: level.type,
              gameModeSlug: modeSlug,
              gameModeName: GAME_MODE_CONFIGS[modeSlug]?.name ?? modeSlug,
              status,
              rewards,
              isBoss: level.type === 'boss' || modeSlug === 'boss-battle',
              isTreasure: level.type === 'treasure' || modeSlug === 'treasure-hunt',
            };
          }),
        };
        }),
      },
    });
  });

  app.get('/levels/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const level = await prisma.level.findUnique({
      where: { id },
      include: { world: true },
    });

    if (!level) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Level not found' },
      });
    }

    const modeSlug = (level.gameModeSlug ?? 'standard') as GameModeSlug;
    const mode = GAME_MODE_CONFIGS[modeSlug];
    const passCriteria = level.passCriteria as unknown as LevelPassCriteria;
    const rewards = level.rewards as { coins: number; xp: number };

    return reply.send({
      success: true,
      data: {
        id: level.id,
        title: level.title,
        type: level.type,
        levelNumber: level.levelNumber,
        world: { id: level.world.id, name: level.world.name, slug: level.world.slug },
        gameMode: { slug: modeSlug, name: mode.name, description: mode.description, config: mode },
        passCriteria,
        rewards,
      },
    });
  });

  app.post('/levels/:id/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const level = await prisma.level.findUnique({ where: { id } });
    if (!level) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Level not found' },
      });
    }

    const passCriteria = level.passCriteria as unknown as LevelPassCriteria;
    const modeSlug = (level.gameModeSlug ?? 'standard') as GameModeSlug;

    const where = {
      isActive: true,
      ...(passCriteria.subject ? { subject: passCriteria.subject } : {}),
      ...(passCriteria.topic ? { topic: passCriteria.topic } : {}),
      ...(passCriteria.difficulty ? { difficulty: passCriteria.difficulty } : {}),
    };

    const excludeIds = await getRecentlySeenQuestionIds(prisma, auth.sub);
    let questions = passCriteria.difficulty
      ? await pickRandomQuestions(
          prisma,
          where,
          passCriteria.questionCount,
          excludeIds,
        )
      : await pickQuestionsForLevel(
          prisma,
          where,
          passCriteria.questionCount,
          level.levelNumber,
          excludeIds,
        );

    if (questions.length === 0) {
      questions = await pickQuestionsRelaxed(
        prisma,
        {
          subject: passCriteria.subject,
          topic: passCriteria.topic,
          difficulty: passCriteria.difficulty,
        },
        passCriteria.questionCount,
        excludeIds,
      );
    }

    if (questions.length === 0) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NO_QUESTIONS', message: 'No questions available for this level' },
      });
    }

    const state: SessionState = {
      sessionType: 'game',
      questionIds: questions.map((q) => q.id),
      responses: [],
      combo: 0,
      topicWrongCounts: {},
      finalized: false,
      gameState: initialGameState(modeSlug, level.id),
    };

    const session = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'game',
        referenceId: level.id,
        answers: state as unknown as object,
      },
    });

    const mode = GAME_MODE_CONFIGS[modeSlug];

    return reply.send({
      success: true,
      data: {
        sessionId: session.id,
        levelId: level.id,
        title: level.title,
        sessionType: 'game',
        gameModeSlug: modeSlug,
        gameMode: mode,
        questions: questions.map(stripQuestionForClient),
        timeLimitSeconds: mode.timeLimitSeconds ?? null,
        shields: mode.shields ?? null,
        bossHp: mode.bossHp ?? null,
      },
    });
  });

  app.post('/levels/:id/complete', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const { id: levelId } = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z.object({ sessionId: z.string().uuid() }).parse(request.body);

    const level = await prisma.level.findUnique({ where: { id: levelId } });
    if (!level) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Level not found' },
      });
    }

    const session = await prisma.gameSession.findFirst({
      where: { id: body.sessionId, userId: auth.sub, sessionType: 'game', referenceId: levelId },
    });

    if (!session || !session.answers) {
      return reply.status(404).send({
        success: false,
        error: { code: 'SESSION_NOT_FOUND', message: 'Game session not found' },
      });
    }

    const state = session.answers as unknown as SessionState;
    if (state.finalized) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_COMPLETED', message: 'Session already completed' },
      });
    }

    const passCriteria = level.passCriteria as unknown as LevelPassCriteria;
    const modeSlug = (level.gameModeSlug ?? 'standard') as GameModeSlug;
    const gameState = state.gameState ?? initialGameState(modeSlug, levelId);
    const evaluation = evaluateLevelPass(modeSlug, gameState, passCriteria);
    const rewards = level.rewards as { coins: number; xp: number };

    const correct = gameState.correctCount;
    const total = state.responses.length;

    let coinsEarned = 0;
    let xpEarned = 0;

    if (evaluation.passed) {
      coinsEarned = rewards.coins + state.responses.reduce((s, r) => s + r.coinsEarned, 0);
      xpEarned = rewards.xp + state.responses.reduce((s, r) => s + r.xpEarned, 0);

      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: coinsEarned,
        xp: xpEarned,
        source: 'level_complete',
        referenceId: levelId,
      });

      await prisma.userLevelProgress.upsert({
        where: { userId_levelId: { userId: auth.sub, levelId } },
        create: {
          userId: auth.sub,
          levelId,
          status: 'completed',
          bestScore: correct,
          stars: correct >= passCriteria.minCorrect ? Math.min(3, Math.ceil((correct / passCriteria.questionCount) * 3)) : 1,
          completedAt: new Date(),
        },
        update: {
          status: 'completed',
          bestScore: Math.max(correct, 0),
          completedAt: new Date(),
        },
      });
    } else {
      coinsEarned = state.responses.reduce((s, r) => s + r.coinsEarned, 0);
      xpEarned = state.responses.reduce((s, r) => s + r.xpEarned, 0);
    }

    await prisma.gameSession.update({
      where: { id: session.id },
      data: {
        answers: { ...state, finalized: true } as object,
        coinsEarned,
        xpEarned,
        maxCombo: state.combo,
        completedAt: new Date(),
      },
    });

    const questions = await prisma.question.findMany({
      where: { id: { in: state.questionIds } },
    });
    const qMap = new Map(questions.map((q) => [q.id, q]));

    const responseBody = {
      success: true,
      data: {
        levelId,
        title: level.title,
        passed: evaluation.passed,
        reason: evaluation.reason,
        correct,
        total,
        coinsEarned,
        xpEarned,
        gameModeSlug: modeSlug,
        bossDefeated: modeSlug === 'boss-battle' && (gameState.bossHpRemaining ?? 1) <= 0,
        shieldsRemaining: gameState.shieldsRemaining,
        results: state.responses.map((r) => {
          const q = qMap.get(r.questionId)!;
          return {
            questionId: r.questionId,
            questionText: q.questionText,
            options: q.options as string[],
            selectedOption: r.selectedOption,
            correctAnswer: q.correctAnswer,
            isCorrect: r.isCorrect,
            explanation: q.explanation,
            coinsEarned: r.coinsEarned,
          };
        }),
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });

  app.post('/levels/:id/answer', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id: levelId } = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z
      .object({
        sessionId: z.string().uuid(),
        questionId: z.string().uuid(),
        selectedOption: z.number().int().min(0).max(5),
      })
      .parse(request.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: body.sessionId, userId: auth.sub, sessionType: 'game', referenceId: levelId },
    });

    if (!session?.answers) {
      return reply.status(404).send({
        success: false,
        error: { code: 'SESSION_NOT_FOUND', message: 'Game session not found' },
      });
    }

    const state = session.answers as unknown as SessionState;
    if (state.finalized) {
      return reply.status(409).send({
        success: false,
        error: { code: 'SESSION_CLOSED', message: 'Session already finalized' },
      });
    }

    const question = await prisma.question.findUnique({ where: { id: body.questionId } });
    if (!question) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Question not found' },
      });
    }

    const isCorrect = body.selectedOption === question.correctAnswer;
    const nextCombo = isCorrect ? state.combo + 1 : 0;
    const reward = calculateAnswerReward(
      'game',
      question.difficulty as Difficulty,
      nextCombo,
      isCorrect,
    );

    const level = await prisma.level.findUnique({ where: { id: levelId } });
    const modeSlug = (level?.gameModeSlug ?? 'standard') as GameModeSlug;
    const passCriteria = (level?.passCriteria ?? { questionCount: 5, minCorrect: 3 }) as unknown as LevelPassCriteria;

    const gameState = applyAnswerToGameState(
      state.gameState ?? initialGameState(modeSlug, levelId),
      isCorrect,
    );

    const responses = [
      ...state.responses,
      {
        questionId: body.questionId,
        selectedOption: body.selectedOption,
        isCorrect,
        coinsEarned: reward.coins,
        xpEarned: reward.xp,
      },
    ];

    const updated: SessionState = {
      ...state,
      responses,
      combo: isCorrect ? nextCombo : 0,
      gameState,
    };

    await recordUserAnswer(prisma, auth.sub, body.questionId, isCorrect);

    const sessionEnded = isGameSessionEnded(modeSlug, gameState, passCriteria, responses.length);

    await prisma.gameSession.update({
      where: { id: session.id },
      data: { answers: updated as object },
    });

    return reply.send({
      success: true,
      data: {
        isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        coinsEarned: reward.coins,
        xpEarned: reward.xp,
        combo: reward.combo,
        comboLabel: reward.comboLabel,
        gameState: {
          shieldsRemaining: gameState.shieldsRemaining,
          bossHpRemaining: gameState.bossHpRemaining,
          bossMaxHp: gameState.bossMaxHp,
          correctCount: gameState.correctCount,
        },
        sessionEnded,
      },
    });
  });
};
