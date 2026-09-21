import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Difficulty, SessionType } from '@wonderrank/shared-types';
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
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  count: z.number().int().min(1).max(20).default(10),
  mode: z
    .enum(['quick', 'topic', 'mixed', 'weak', 'daily', 'random'])
    .default('topic'),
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
      where: { subject, isActive: true, status: 'validated' },
      _count: { id: true },
    });
    const countMap = Object.fromEntries(counts.map((c) => [c.topic, c._count.id]));

    // Only count mastery for topics the user actually answered in a Practice
    // session — mission/exam answers must not light up the Practice path.
    const practiceSessions = await prisma.gameSession.findMany({
      where: { userId: auth.sub, sessionType: 'practice' },
      select: { answers: true },
    });
    const answeredIds = new Set<string>();
    for (const session of practiceSessions) {
      const state = session.answers as { responses?: Array<{ questionId: string }> } | null;
      for (const response of state?.responses ?? []) {
        if (response.questionId) answeredIds.add(response.questionId);
      }
    }
    const practicedTopics = new Set<string>();
    if (answeredIds.size > 0) {
      const qs = await prisma.question.findMany({
        where: { id: { in: [...answeredIds] }, subject },
        select: { topic: true },
      });
      for (const q of qs) practicedTopics.add(q.topic);
    }

    return reply.send({
      success: true,
      data: nodes.map((node) => {
        const row = node.mastery[0];
        const practiced = practicedTopics.has(node.slug);
        return {
          slug: node.slug,
          name: node.name,
          questionCount: countMap[node.slug] ?? 0,
          mastery:
            practiced && row && row.questionsSolved > 0
              ? Math.floor(row.masteryPct)
              : null,
        };
      }),
    });
  });

  app.post('/practice/session', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = StartSchema.parse(request.body);
    const excludeIds = await getRecentlySeenQuestionIds(prisma, auth.sub);

    let topic = body.topic;
    let difficulty = body.difficulty;

    if (body.mode === 'quick') {
      topic = undefined;
      difficulty = difficulty ?? 'easy';
    } else if (body.mode === 'random' || body.mode === 'mixed') {
      topic = undefined;
    } else if (body.mode === 'weak') {
      const weak = await prisma.skillMastery.findMany({
        where: { userId: auth.sub, skillNode: { subject: body.subject } },
        orderBy: { masteryPct: 'asc' },
        take: 1,
        include: { skillNode: true },
      });
      topic = weak[0]?.skillNode.slug ?? body.topic;
    } else if (body.mode === 'daily') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const mission = await prisma.dailyMission.findFirst({
        where: { scheduledDate: { gte: today, lt: tomorrow }, isPublished: true },
        include: { questions: { include: { question: true }, orderBy: { sortOrder: 'asc' } } },
      });
      if (mission && mission.questions.length > 0) {
        const qs = mission.questions
          .map((mq) => mq.question)
          .filter((q) => q.isActive && q.status === 'validated')
          .slice(0, body.count);
        if (qs.length > 0) {
          const state: SessionState = {
            sessionType: 'practice',
            questionIds: qs.map((q) => q.id),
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
              questions: qs.map(stripQuestionForClient),
            },
          });
        }
      }
    }

    const questions = await pickQuestionsRelaxed(
      prisma,
      {
        subject: body.subject,
        ...(topic ? { topic } : {}),
        ...(difficulty ? { difficulty } : {}),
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

    await prisma.practiceAttemptItem.create({
      data: {
        userId: auth.sub,
        questionId: body.questionId,
        sessionId: session.id,
        selectedAnswer: body.selectedOption,
        isCorrect,
        timeMs: body.timeMs ?? null,
        subject: question.subject,
        topic: question.topic,
        difficulty: question.difficulty,
      },
    });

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
        solution: question.solution,
        coinsEarned: reward.coins,
        xpEarned: reward.xp,
        combo: comboEnabledForSession(state.sessionType) ? reward.combo : undefined,
        comboLabel: reward.comboLabel,
        newQuest,
        followUpQuestion,
      },
    });
  });

  app.get('/practice/analytics', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const subject = z.enum(['maths', 'english', 'reasoning']).optional().parse(
      (request.query as { subject?: string }).subject,
    );

    const where = {
      userId: auth.sub,
      ...(subject ? { subject } : {}),
    };

    const items = await prisma.practiceAttemptItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    const bySubject: Record<string, { attempted: number; correct: number; timeMs: number }> = {};
    const byTopic: Record<string, { attempted: number; correct: number; timeMs: number; subject: string }> = {};

    for (const row of items) {
      const s = (bySubject[row.subject] ??= { attempted: 0, correct: 0, timeMs: 0 });
      s.attempted++;
      if (row.isCorrect) s.correct++;
      s.timeMs += row.timeMs ?? 0;

      const t = (byTopic[row.topic] ??= {
        attempted: 0,
        correct: 0,
        timeMs: 0,
        subject: row.subject,
      });
      t.attempted++;
      if (row.isCorrect) t.correct++;
      t.timeMs += row.timeMs ?? 0;
    }

    const subjectStats = Object.entries(bySubject).map(([id, v]) => ({
      subject: id,
      attempted: v.attempted,
      correct: v.correct,
      accuracy: v.attempted ? Math.round((v.correct / v.attempted) * 1000) / 10 : 0,
      averageTimeMs: v.attempted ? Math.round(v.timeMs / v.attempted) : null,
    }));

    const topicStats = Object.entries(byTopic)
      .map(([slug, v]) => ({
        topic: slug,
        subject: v.subject,
        attempted: v.attempted,
        correct: v.correct,
        accuracy: v.attempted ? Math.round((v.correct / v.attempted) * 1000) / 10 : 0,
        averageTimeMs: v.attempted ? Math.round(v.timeMs / v.attempted) : null,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);

    const weakTopics = topicStats.filter((t) => t.attempted >= 3).slice(0, 5);
    const recommendations = weakTopics.map(
      (t) =>
        `You are getting ${t.accuracy}% correct in ${t.topic.replace(/_/g, ' ')} (${t.attempted} attempts).`,
    );

    return reply.send({
      success: true,
      data: {
        totalAttempts: items.length,
        subjectStats,
        topicStats,
        recommendations,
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
