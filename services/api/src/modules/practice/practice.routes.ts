import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Difficulty, SessionType } from '@bankez/shared-types';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  calculateAnswerReward,
  calculatePracticeSubmitBonuses,
  comboEnabledForSession,
} from '../../engines/economy.engine.js';
import { awardEconomy } from '../../services/economy.service.js';
import { updateMasteryForTopic } from '../../services/mastery.service.js';
import { createWeaknessQuest } from '../../engines/quest.engine.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import {
  getRecentlySeenQuestionIds,
  pickRandomQuestions,
  recordUserAnswer,
  stripQuestionForClient,
} from '../../lib/question.service.js';

const StartSchema = z.object({
  subject: z.enum(['maths', 'english', 'reasoning']),
  topic: z.string().optional(),
  count: z.number().int().min(1).max(20).default(10),
});

const AnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOption: z.number().int().min(0).max(3),
  timeMs: z.number().int().min(0).optional(),
});

interface SessionState {
  sessionType: SessionType;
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

function parseSessionState(raw: unknown): SessionState {
  return raw as SessionState;
}

export const practiceRoutes: FastifyPluginAsync = async (app) => {
  app.get('/practice/topics', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const subject = z.enum(['maths', 'english', 'reasoning']).parse(
      (request.query as { subject?: string }).subject ?? 'maths',
    );

    const nodes = await prisma.skillNode.findMany({
      where: { subject },
      orderBy: { sortOrder: 'asc' },
      include: {
        mastery: { where: { userId: auth.sub }, take: 1 },
      },
    });

    const counts = await prisma.question.groupBy({
      by: ['topic'],
      where: { subject, isActive: true },
      _count: { id: true },
    });
    const countMap = Object.fromEntries(counts.map((c) => [c.topic, c._count.id]));

    return reply.send({
      success: true,
      data: nodes.map((node) => ({
        slug: node.slug,
        name: node.name,
        questionCount: countMap[node.slug] ?? 0,
        mastery: node.mastery[0] ? Math.floor(node.mastery[0].masteryPct) : null,
      })),
    });
  });

  app.post('/practice/session', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = StartSchema.parse(request.body);
    const excludeIds = await getRecentlySeenQuestionIds(prisma, auth.sub);
    const questions = await pickRandomQuestions(
      prisma,
      {
        subject: body.subject,
        ...(body.topic ? { topic: body.topic } : {}),
      },
      body.count,
      excludeIds,
    );

    if (questions.length === 0) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_QUESTIONS', message: 'No questions found for filters' },
      });
    }

    const state: SessionState = {
      sessionType: 'practice',
      questionIds: questions.map((q) => q.id),
      responses: [],
      combo: 0,
      topicWrongCounts: {},
      finalized: false,
    };

    const session = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'practice',
        answers: state as object,
      },
    });

    return reply.send({
      success: true,
      data: {
        sessionId: session.id,
        sessionType: 'practice',
        questions: questions.map(stripQuestionForClient),
      },
    });
  });

  app.post('/practice/session/:id/answer', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = request.params as { id: string };
    const body = AnswerSchema.parse(request.body);

    const session = await prisma.gameSession.findFirst({
      where: { id, userId: auth.sub, completedAt: null },
    });

    if (!session) {
      return reply.status(404).send({
        success: false,
        error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' },
      });
    }

    const state = parseSessionState(session.answers);
    if (state.finalized || !state.questionIds.includes(body.questionId)) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_QUESTION', message: 'Question not in session' },
      });
    }

    if (state.responses.some((r) => r.questionId === body.questionId)) {
      return reply.status(400).send({
        success: false,
        error: { code: 'ALREADY_ANSWERED', message: 'Question already answered' },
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
      state.sessionType,
      question.difficulty as Difficulty,
      isCorrect ? nextCombo : state.combo,
      isCorrect,
    );

    if (isCorrect) {
      state.combo = nextCombo;
    } else {
      state.topicWrongCounts[question.topic] = (state.topicWrongCounts[question.topic] ?? 0) + 1;
      state.combo = 0;
    }

    state.responses.push({
      questionId: body.questionId,
      selectedOption: body.selectedOption,
      isCorrect,
      coinsEarned: reward.coins,
      xpEarned: reward.xp,
    });

    await awardEconomy(prisma, {
      userId: auth.sub,
      coins: reward.coins,
      xp: reward.xp,
      source: 'practice_answer',
      referenceId: session.id,
    });

    await recordUserAnswer(prisma, auth.sub, body.questionId, isCorrect);

    const mastery = await updateMasteryForTopic(
      prisma,
      auth.sub,
      question.topic,
      question.subject,
      isCorrect,
    );

    let newQuest: { id: string; title: string } | null = null;
    if (!isCorrect && mastery) {
      newQuest = await createWeaknessQuest(prisma, {
        userId: auth.sub,
        topicSlug: mastery.topicSlug,
        topicName: mastery.topicName,
        attemptedCount: mastery.attemptedCount,
        masteryPct: mastery.masteryPct,
        sessionWrongCount: state.topicWrongCounts[question.topic] ?? 0,
      });
    }

    await prisma.gameSession.update({
      where: { id: session.id },
      data: {
        answers: state as object,
        coinsEarned: session.coinsEarned + reward.coins,
        xpEarned: session.xpEarned + reward.xp,
        maxCombo: Math.max(session.maxCombo, isCorrect ? nextCombo : session.maxCombo),
      },
    });

    return reply.send({
      success: true,
      data: {
        isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        coinsEarned: reward.coins,
        xpEarned: reward.xp,
        combo: comboEnabledForSession(state.sessionType) ? reward.combo : undefined,
        comboLabel: reward.comboLabel,
        newQuest,
      },
    });
  });

  app.post('/practice/session/:id/submit', async (request, reply) => {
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
    if (cached) {
      return reply.send(cached);
    }

    const { id } = request.params as { id: string };
    const session = await prisma.gameSession.findFirst({
      where: { id, userId: auth.sub },
    });

    if (!session) {
      return reply.status(404).send({
        success: false,
        error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' },
      });
    }

    const state = parseSessionState(session.answers);
    const correct = state.responses.filter((r) => r.isCorrect).length;
    const answered = state.responses.length;
    const bonusLines = !state.finalized
      ? calculatePracticeSubmitBonuses(correct, answered)
      : [];

    let bonusCoins = 0;
    let bonusXp = 0;

    if (!state.finalized && bonusLines.length > 0) {
      for (const line of bonusLines) {
        bonusCoins += line.coins;
        bonusXp += line.xp;
      }
      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: bonusCoins,
        xp: bonusXp,
        source: 'practice_session_bonus',
        referenceId: session.id,
        idempotencyKey,
      });
    }

    state.finalized = true;
    await prisma.gameSession.update({
      where: { id: session.id },
      data: {
        answers: state as object,
        completedAt: new Date(),
        coinsEarned: session.coinsEarned + bonusCoins,
        xpEarned: session.xpEarned + bonusXp,
      },
    });

    const response = {
      success: true,
      data: {
        sessionId: session.id,
        answered,
        correct,
        coinsEarned: session.coinsEarned + bonusCoins,
        xpEarned: session.xpEarned + bonusXp,
        bonusLines,
        perfectScore: answered > 0 && correct === answered,
      },
    };

    await storeIdempotencyResponse(auth.sub, idempotencyKey, response);
    return reply.send(response);
  });
};
