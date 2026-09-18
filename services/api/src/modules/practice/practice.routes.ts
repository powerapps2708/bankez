import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Difficulty, SessionType } from '@bankez/shared-types';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  calculateAnswerReward,
  calculatePracticeSubmitBonuses,
  comboEnabledForSession,
  HINT_COST_COINS,
} from '../../engines/economy.engine.js';
import { awardEconomy, ensureUserLevel, spendCoins } from '../../services/economy.service.js';
import { updateMasteryForTopic } from '../../services/mastery.service.js';
import { createWeaknessQuest } from '../../engines/quest.engine.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import {
  getRecentlySeenQuestionIds,
  pickQuestionsRelaxed,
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

const HintSchema = z.object({
  questionId: z.string().uuid(),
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
  /** Questions the learner has paid to see a hint for. */
  hintsUsed?: string[];
  /** Hinted questions that have already pulled in their follow-up drill. */
  followUpsGiven?: string[];
}

function parseSessionState(raw: unknown): SessionState {
  const state = raw as SessionState;
  // Sessions created before hints existed have neither array.
  state.hintsUsed ??= [];
  state.followUpsGiven ??= [];
  return state;
}

/**
 * After a hint, the learner gets one more question built from the same template
 * with different numbers, so the method they were just taught gets used while
 * it is fresh. Returns null when the bank has nothing comparable left.
 */
async function pickFollowUpQuestion(question: {
  id: string;
  topic: string;
  subject: string;
  templateKey: string | null;
  difficulty: string;
}, excludeIds: string[]) {
  const exclude = [...excludeIds, question.id];

  if (question.templateKey) {
    const sibling = await pickRandomQuestions(
      prisma,
      { templateKey: question.templateKey },
      1,
      exclude,
    );
    if (sibling.length > 0) return sibling[0];
  }

  // No sibling left from that exact template — stay on the same topic and
  // difficulty so the drill is still recognisably the same kind of problem.
  const sameShape = await pickRandomQuestions(
    prisma,
    { subject: question.subject, topic: question.topic, difficulty: question.difficulty },
    1,
    exclude,
  );
  return sameShape[0] ?? null;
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
    const questions = await pickQuestionsRelaxed(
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
      hintsUsed: [],
      followUpsGiven: [],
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

  app.post('/practice/session/:id/hint', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = request.params as { id: string };
    const body = HintSchema.parse(request.body);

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
        error: { code: 'ALREADY_ANSWERED', message: 'Hints are only available before you answer' },
      });
    }

    const question = await prisma.question.findUnique({ where: { id: body.questionId } });
    if (!question?.hint) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_HINT', message: 'No hint available for this question' },
      });
    }

    // Re-opening a hint the learner already paid for must not charge again.
    const alreadyBought = state.hintsUsed!.includes(body.questionId);
    const balanceRow = await ensureUserLevel(prisma, auth.sub);
    let balance = balanceRow.coinBalance;

    if (!alreadyBought) {
      const spend = await spendCoins(prisma, {
        userId: auth.sub,
        amount: HINT_COST_COINS,
        source: 'practice_hint',
        referenceId: session.id,
      });

      if (!spend.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'INSUFFICIENT_COINS',
            message: `You need ${HINT_COST_COINS} coins for a hint. You have ${spend.balance}.`,
          },
        });
      }

      balance = spend.balance;
      state.hintsUsed!.push(body.questionId);
      await prisma.gameSession.update({
        where: { id: session.id },
        data: { answers: state as object },
      });
    }

    return reply.send({
      success: true,
      data: {
        hint: question.hint,
        coinsSpent: alreadyBought ? 0 : HINT_COST_COINS,
        coinBalance: balance,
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

    // A hint teaches a method, so the learner immediately gets one more
    // question of the same shape to apply it to. Only one follow-up per hinted
    // question, otherwise the session could extend forever.
    let followUpQuestion = null;
    if (
      state.hintsUsed!.includes(body.questionId) &&
      !state.followUpsGiven!.includes(body.questionId)
    ) {
      const followUp = await pickFollowUpQuestion(question, state.questionIds);
      if (followUp) {
        state.questionIds.push(followUp.id);
        state.followUpsGiven!.push(body.questionId);
        followUpQuestion = stripQuestionForClient(followUp);
      }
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
        followUpQuestion,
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
