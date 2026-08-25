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

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = generateCode();
    const existing = await prisma.challenge.findUnique({ where: { code } });
    if (!existing) return code;
  }
  throw new Error('Could not generate challenge code');
}

function stripQuestion(q: {
  id: string;
  questionText: string;
  options: unknown;
  subject: string;
  topic: string;
  difficulty: string;
}) {
  return {
    id: q.id,
    questionText: q.questionText,
    options: q.options as string[],
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
  };
}

export const competeRoutes: FastifyPluginAsync = async (app) => {
  app.post('/challenges', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = z
      .object({
        subject: z.enum(['maths', 'english', 'reasoning']),
        questionCount: z.number().int().min(5).max(20).default(10),
        durationMinutes: z.number().int().min(3).max(30).default(5),
        difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
      })
      .parse(request.body);

    const where = {
      isActive: true,
      subject: body.subject,
      ...(body.difficulty ? { difficulty: body.difficulty } : {}),
    };

    const questions = await prisma.question.findMany({
      where,
      take: body.questionCount,
      orderBy: { createdAt: 'desc' },
    });

    if (questions.length < body.questionCount) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NOT_ENOUGH_QUESTIONS', message: 'Not enough questions for this challenge' },
      });
    }

    const code = await uniqueCode();
    const user = await prisma.user.findUnique({ where: { id: auth.sub } });

    const challenge = await prisma.challenge.create({
      data: {
        creatorId: auth.sub,
        code,
        subject: body.subject,
        questionCount: body.questionCount,
        durationMinutes: body.durationMinutes,
        difficulty: body.difficulty,
        questionIds: questions.map((q) => q.id),
        participants: {
          create: {
            userId: auth.sub,
            displayName: user?.displayName ?? 'Player',
          },
        },
      },
      include: { participants: true },
    });

    return reply.send({
      success: true,
      data: {
        id: challenge.id,
        code: challenge.code,
        subject: challenge.subject,
        questionCount: challenge.questionCount,
        durationMinutes: challenge.durationMinutes,
        status: challenge.status,
        isCreator: true,
        participants: challenge.participants.map((p) => ({
          userId: p.userId,
          displayName: p.displayName,
          score: p.score,
          finished: Boolean(p.finishedAt),
        })),
      },
    });
  });

  app.get('/challenges/:code', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { code } = z.object({ code: z.string().min(4).max(8) }).parse(request.params);

    const challenge = await prisma.challenge.findUnique({
      where: { code: code.toUpperCase() },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Challenge not found' },
      });
    }

    return reply.send({
      success: true,
      data: {
        id: challenge.id,
        code: challenge.code,
        subject: challenge.subject,
        questionCount: challenge.questionCount,
        durationMinutes: challenge.durationMinutes,
        status: challenge.status,
        isCreator: challenge.creatorId === auth.sub,
        participants: challenge.participants.map((p) => ({
          userId: p.userId,
          displayName: p.displayName,
          score: p.score,
          coinsEarned: p.coinsEarned,
          finished: Boolean(p.finishedAt),
        })),
      },
    });
  });

  app.post('/challenges/:code/join', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { code } = z.object({ code: z.string().min(4).max(8) }).parse(request.params);

    const challenge = await prisma.challenge.findUnique({
      where: { code: code.toUpperCase() },
      include: { participants: true },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Challenge not found' },
      });
    }

    if (challenge.status !== 'waiting') {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_STARTED', message: 'Challenge already in progress' },
      });
    }

    const already = challenge.participants.find((p) => p.userId === auth.sub);
    if (already) {
      return reply.send({ success: true, data: { challengeId: challenge.id, code: challenge.code } });
    }

    const user = await prisma.user.findUnique({ where: { id: auth.sub } });
    await prisma.challengeParticipant.create({
      data: {
        challengeId: challenge.id,
        userId: auth.sub,
        displayName: user?.displayName ?? 'Player',
      },
    });

    return reply.send({
      success: true,
      data: { challengeId: challenge.id, code: challenge.code },
    });
  });

  app.post('/challenges/:id/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Challenge not found' },
      });
    }

    if (challenge.creatorId !== auth.sub) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Only the creator can start' },
      });
    }

    if (challenge.participants.length < 2) {
      return reply.status(400).send({
        success: false,
        error: { code: 'NEED_PLAYERS', message: 'Need at least 2 players to start' },
      });
    }

    const questionIds = challenge.questionIds as string[];
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    const ordered = questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter(Boolean) as typeof questions;

    await prisma.challenge.update({
      where: { id },
      data: { status: 'active' },
    });

    return reply.send({
      success: true,
      data: {
        challengeId: challenge.id,
        status: 'active',
        participantCount: challenge.participants.length,
      },
    });
  });

  app.post('/challenges/:id/play', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Challenge not found' },
      });
    }

    if (!challenge.participants.some((p) => p.userId === auth.sub)) {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_PARTICIPANT', message: 'Join the challenge first' },
      });
    }

    if (challenge.status !== 'active') {
      return reply.status(409).send({
        success: false,
        error: { code: 'NOT_ACTIVE', message: 'Challenge has not started yet' },
      });
    }

    const questionIds = challenge.questionIds as string[];
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    const ordered = questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter(Boolean) as typeof questions;

    const session = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'challenge',
        referenceId: challenge.id,
        answers: {
          sessionType: 'challenge',
          challengeId: challenge.id,
          questionIds,
          responses: [],
          combo: 0,
          finalized: false,
        },
      },
    });

    return reply.send({
      success: true,
      data: {
        sessionId: session.id,
        challengeId: challenge.id,
        title: `Challenge ${challenge.code}`,
        sessionType: 'challenge',
        durationMinutes: challenge.durationMinutes,
        questions: ordered.map(stripQuestion),
      },
    });
  });

  app.post('/challenges/:id/submit', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z
      .object({
        sessionId: z.string().uuid(),
        answers: z.array(
          z.object({
            questionId: z.string().uuid(),
            selectedOption: z.number().int().min(0).max(5),
          }),
        ),
      })
      .parse(request.body);

    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Challenge not found' },
      });
    }

    const participant = challenge.participants.find((p) => p.userId === auth.sub);
    if (!participant) {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_PARTICIPANT', message: 'Not in this challenge' },
      });
    }

    if (participant.finishedAt) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_SUBMITTED', message: 'Already submitted' },
      });
    }

    const questionIds = challenge.questionIds as string[];
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    const qMap = new Map(questions.map((q) => [q.id, q]));

    let score = 0;
    const results = body.answers.map((a) => {
      const q = qMap.get(a.questionId)!;
      const isCorrect = a.selectedOption === q.correctAnswer;
      if (isCorrect) score += 1;
      return {
        questionId: a.questionId,
        questionText: q.questionText,
        options: q.options as string[],
        selectedOption: a.selectedOption,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    await prisma.challengeParticipant.update({
      where: { challengeId_userId: { challengeId: id, userId: auth.sub } },
      data: { score, finishedAt: new Date() },
    });

    const updatedParticipants = await prisma.challengeParticipant.findMany({
      where: { challengeId: id },
    });

    const allFinished = updatedParticipants.every((p) => p.finishedAt);
    let winnerId: string | null = null;
    let winnerCoins = 0;

    if (allFinished) {
      const maxScore = Math.max(...updatedParticipants.map((p) => p.score));
      const winners = updatedParticipants.filter((p) => p.score === maxScore);
      winnerId = winners[0]?.userId ?? null;
      winnerCoins = Math.min(50 + challenge.questionCount * 5, 150);

      if (winnerId) {
        await prisma.challengeParticipant.update({
          where: { challengeId_userId: { challengeId: id, userId: winnerId } },
          data: { coinsEarned: winnerCoins },
        });

        await awardEconomy(prisma, {
          userId: winnerId,
          coins: winnerCoins,
          xp: 30,
          source: 'compete_win',
          referenceId: id,
          idempotencyKey: idempotencyKey ?? undefined,
        });
      }

      await prisma.challenge.update({ where: { id }, data: { status: 'completed' } });
    }

    const responseBody = {
      success: true,
      data: {
        challengeId: id,
        code: challenge.code,
        score,
        total: questionIds.length,
        passed: score > 0,
        winnerId,
        winnerCoins,
        allFinished,
        podium: updatedParticipants
          .map((p) => ({
            userId: p.userId,
            displayName: p.displayName,
            score: p.userId === auth.sub ? score : p.score,
            coinsEarned: p.userId === winnerId ? winnerCoins : p.coinsEarned,
            isYou: p.userId === auth.sub,
          }))
          .sort((a, b) => b.score - a.score),
        results,
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });
};
