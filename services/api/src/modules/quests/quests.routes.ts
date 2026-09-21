import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { awardEconomy } from '../../services/economy.service.js';
import { stripQuestionForClient, getRecentlySeenQuestionIds, pickQuestionsRelaxed } from '../../lib/question.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';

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
}

const QUEST_REWARDS = { coins: 50, xp: 100 };

export const questsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/quests/active', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const quests = await prisma.userQuest.findMany({
      where: {
        userId: auth.sub,
        status: { in: ['discovered', 'in_progress'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({
      success: true,
      data: quests.map((q) => {
        const prog = q.progress as { answered?: number; total?: number } | null;
        return {
          id: q.id,
          type: q.type,
          title: q.title,
          status: q.status,
          progress: prog?.answered ?? 0,
          total: prog?.total ?? 5,
          topicSlug: q.topicSlug,
          rewards: QUEST_REWARDS,
        };
      }),
    });
  });

  app.post('/quests/:id/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = request.params as { id: string };
    const quest = await prisma.userQuest.findFirst({
      where: {
        id,
        userId: auth.sub,
        status: { in: ['discovered', 'in_progress'] },
      },
    });

    if (!quest) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Quest not found or already completed' },
      });
    }

    const excludeIds = await getRecentlySeenQuestionIds(prisma, auth.sub);
    // Prefer easier items when the topic has them, but never refuse a quest
    // just because the bank for that topic is all hard (RC, syllogism, etc.).
    let questions = await pickQuestionsRelaxed(
      prisma,
      {
        topic: quest.topicSlug ?? undefined,
        difficulty: { in: ['easy', 'medium'] },
      },
      5,
      excludeIds,
    );
    if (questions.length === 0) {
      questions = await pickQuestionsRelaxed(
        prisma,
        { topic: quest.topicSlug ?? undefined },
        5,
        excludeIds,
      );
    }

    if (questions.length === 0) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_QUESTIONS', message: 'No questions for this quest topic' },
      });
    }

    await prisma.userQuest.update({
      where: { id: quest.id },
      data: { status: 'in_progress', progress: { answered: 0, total: questions.length } },
    });

    const state: SessionState = {
      sessionType: 'quest',
      questionIds: questions.map((q) => q.id),
      responses: [],
      combo: 0,
      topicWrongCounts: {},
      finalized: false,
    };

    const session = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'quest',
        referenceId: quest.id,
        answers: state as object,
      },
    });

    return reply.send({
      success: true,
      data: {
        sessionId: session.id,
        questId: quest.id,
        title: quest.title,
        sessionType: 'quest',
        questions: questions.map(stripQuestionForClient),
      },
    });
  });

  app.post('/quests/:id/complete', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (!idempotencyKey) {
      return reply.status(400).send({
        success: false,
        error: { code: 'MISSING_IDEMPOTENCY_KEY', message: 'Idempotency-Key header required' },
      });
    }

    const cached = await getIdempotencyResponse<unknown>(auth.sub, idempotencyKey);
    if (cached) return reply.send(cached);

    const { id } = request.params as { id: string };
    const body = z.object({ sessionId: z.string().uuid() }).parse(request.body);

    const quest = await prisma.userQuest.findFirst({
      where: { id, userId: auth.sub, status: 'in_progress' },
    });

    const session = await prisma.gameSession.findFirst({
      where: { id: body.sessionId, userId: auth.sub, sessionType: 'quest', referenceId: id },
    });

    if (!quest || !session) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Quest session not found' },
      });
    }

    const state = session.answers as unknown as SessionState;
    const responses = state.responses ?? [];
    const correct = responses.filter((r) => r.isCorrect).length;
    const total = state.questionIds.length;
    // Bonus only when something was answered correctly — scaled by score.
    const questBonusCoins =
      correct > 0 ? Math.max(5, Math.round((QUEST_REWARDS.coins * correct) / Math.max(total, 1))) : 0;
    const questBonusXp =
      correct > 0 ? Math.max(8, Math.round((QUEST_REWARDS.xp * correct) / Math.max(total, 1))) : 0;

    if (questBonusCoins > 0 || questBonusXp > 0) {
      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: questBonusCoins,
        xp: questBonusXp,
        source: 'weakness_quest_complete',
        referenceId: quest.id,
        idempotencyKey,
      });
    }

    await prisma.userQuest.update({
      where: { id: quest.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        progress: { answered: responses.length, total: state.questionIds.length },
        rewardsClaimed: questBonusCoins > 0 || questBonusXp > 0,
      },
    });

    await prisma.gameSession.update({
      where: { id: session.id },
      data: {
        completedAt: new Date(),
        coinsEarned: session.coinsEarned + questBonusCoins,
        xpEarned: session.xpEarned + questBonusXp,
      },
    });

    const questionRows = await prisma.question.findMany({
      where: { id: { in: state.questionIds } },
    });
    const qMap = new Map(questionRows.map((q) => [q.id, q]));

    const results = responses.map((r) => {
      const q = qMap.get(r.questionId);
      return {
        questionId: r.questionId,
        isCorrect: r.isCorrect,
        correctAnswer: q?.correctAnswer ?? 0,
        explanation: q?.explanation ?? null,
        coinsEarned: r.coinsEarned,
        comboLabel: null as string | null,
      };
    });

    const bonusLines =
      questBonusCoins > 0 || questBonusXp > 0
        ? [{ label: 'Quest Complete Bonus', coins: questBonusCoins, xp: questBonusXp }]
        : [];

    const response = {
      success: true,
      data: {
        questId: quest.id,
        title: quest.title,
        score: correct,
        total: state.questionIds.length,
        coinsEarned: session.coinsEarned + questBonusCoins,
        xpEarned: session.xpEarned + questBonusXp,
        maxCombo: session.maxCombo,
        bonusLines,
        results,
      },
    };

    await storeIdempotencyResponse(auth.sub, idempotencyKey, response);
    return reply.send(response);
  });
};
