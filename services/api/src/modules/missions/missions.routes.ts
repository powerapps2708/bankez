import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { awardEconomy } from '../../services/economy.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { ensureTodayDailyMission, pickQuestionsRelaxed, stripQuestionForClient } from '../../lib/question.service.js';

function istDateString(d = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

interface SessionState {
  sessionType: string;
  questionIds: string[];
  responses: unknown[];
  combo: number;
  topicWrongCounts: Record<string, number>;
  finalized: boolean;
}

export const missionsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/missions/today', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    await ensureTodayDailyMission(prisma);
    const today = new Date(istDateString());

    const mission = await prisma.dailyMission.findFirst({
      where: { scheduledDate: today, isPublished: true },
      include: { attempts: { where: { userId: auth.sub }, take: 1 } },
    });

    if (!mission) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_MISSION', message: 'No mission scheduled for today' },
      });
    }

    const attempt = mission.attempts[0];
    const rewards = mission.rewards as { coins: number; xp: number };

    return reply.send({
      success: true,
      data: {
        id: mission.id,
        title: mission.title,
        total: mission.questionCount,
        progress: attempt ? mission.questionCount : 0,
        completed: Boolean(attempt),
        rewards,
      },
    });
  });

  app.post('/missions/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    await ensureTodayDailyMission(prisma);
    const today = new Date(istDateString());
    const mission = await prisma.dailyMission.findFirst({
      where: { scheduledDate: today, isPublished: true },
      include: {
        questions: { include: { question: true }, orderBy: { sortOrder: 'asc' } },
        attempts: { where: { userId: auth.sub }, take: 1 },
      },
    });

    if (!mission) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_MISSION', message: 'No mission scheduled for today' },
      });
    }

    if (mission.attempts[0]) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_COMPLETED', message: 'Mission already completed today' },
      });
    }

    let questions = mission.questions.map((mq) => mq.question);
    if (questions.length === 0) {
      questions = await pickQuestionsRelaxed(prisma, {}, mission.questionCount);
      for (let i = 0; i < questions.length; i++) {
        await prisma.dailyMissionQuestion.create({
          data: { missionId: mission.id, questionId: questions[i].id, sortOrder: i + 1 },
        });
      }
    }
    if (questions.length === 0) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NO_QUESTIONS', message: 'No questions found for filters' },
      });
    }

    const state: SessionState = {
      sessionType: 'mission',
      questionIds: questions.map((q) => q.id),
      responses: [],
      combo: 0,
      topicWrongCounts: {},
      finalized: false,
    };

    const session = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'mission',
        referenceId: mission.id,
        answers: state as object,
      },
    });

    return reply.send({
      success: true,
      data: {
        sessionId: session.id,
        missionId: mission.id,
        title: mission.title,
        sessionType: 'mission',
        questions: questions.map(stripQuestionForClient),
      },
    });
  });

  app.post('/missions/complete', async (request, reply) => {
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

    const body = z.object({ sessionId: z.string().uuid() }).parse(request.body);
    const today = new Date(istDateString());

    const session = await prisma.gameSession.findFirst({
      where: { id: body.sessionId, userId: auth.sub, sessionType: 'mission' },
    });

    if (!session || !session.referenceId) {
      return reply.status(404).send({
        success: false,
        error: { code: 'SESSION_NOT_FOUND', message: 'Mission session not found' },
      });
    }

    const state = session.answers as unknown as SessionState;
    const mission = await prisma.dailyMission.findFirst({
      where: { id: session.referenceId, scheduledDate: today, isPublished: true },
      include: {
        questions: { include: { question: true } },
        attempts: { where: { userId: auth.sub }, take: 1 },
      },
    });

    if (!mission || mission.attempts[0]) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_COMPLETED', message: 'Mission already completed' },
      });
    }

    const responses = state.responses as Array<{
      questionId: string;
      selectedOption: number;
      isCorrect: boolean;
      coinsEarned: number;
      xpEarned: number;
    }>;

    const missionRewards = mission.rewards as { coins: number; xp: number };
    const totalCoins = session.coinsEarned + missionRewards.coins;
    const totalXp = session.xpEarned + missionRewards.xp;
    const correct = responses.filter((r) => r.isCorrect).length;

    await awardEconomy(prisma, {
      userId: auth.sub,
      coins: missionRewards.coins,
      xp: missionRewards.xp,
      source: 'daily_mission_complete',
      referenceId: mission.id,
      idempotencyKey,
    });

    const levelRow = await prisma.userLevel.findUnique({ where: { userId: auth.sub } });
    const lastDate = levelRow?.lastMissionDate ? istDateString(levelRow.lastMissionDate) : null;
    const todayStr = istDateString();
    const yesterdayStr = istDateString(new Date(Date.now() - 86_400_000));

    let newStreak = 1;
    if (lastDate === yesterdayStr) newStreak = (levelRow?.currentStreak ?? 0) + 1;
    else if (lastDate === todayStr) newStreak = levelRow?.currentStreak ?? 1;

    await prisma.userLevel.update({
      where: { userId: auth.sub },
      data: {
        currentStreak: newStreak,
        longestStreak: Math.max(levelRow?.longestStreak ?? 0, newStreak),
        lastMissionDate: today,
      },
    });

    const questionMap = new Map(mission.questions.map((mq) => [mq.questionId, mq.question]));
    const results = responses.map((r) => {
      const q = questionMap.get(r.questionId);
      return {
        questionId: r.questionId,
        isCorrect: r.isCorrect,
        correctAnswer: q?.correctAnswer ?? 0,
        explanation: q?.explanation ?? null,
        coinsEarned: r.coinsEarned,
        comboLabel: null as string | null,
      };
    });

    await prisma.missionAttempt.create({
      data: {
        userId: auth.sub,
        missionId: mission.id,
        answers: responses,
        score: correct,
        coinsEarned: totalCoins,
        xpEarned: totalXp,
        maxCombo: session.maxCombo,
      },
    });

    await prisma.gameSession.update({
      where: { id: session.id },
      data: { completedAt: new Date() },
    });

    const response = {
      success: true,
      data: {
        missionId: mission.id,
        title: mission.title,
        score: correct,
        total: mission.questionCount,
        coinsEarned: totalCoins,
        xpEarned: totalXp,
        maxCombo: session.maxCombo,
        streak: newStreak,
        bonusLines: [{ label: 'Daily Mission Complete Bonus', coins: missionRewards.coins, xp: missionRewards.xp }],
        results,
      },
    };

    await storeIdempotencyResponse(auth.sub, idempotencyKey, response);
    return reply.send(response);
  });
};
