import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { awardEconomy } from '../../services/economy.service.js';
import { pickQuestionsRelaxed } from '../../lib/question.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { ensureUserShortId, findUserByShortId } from '../../lib/shortId.js';

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;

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

function lobbyPayload(
  challenge: {
    id: string;
    code: string;
    subject: string;
    questionCount: number;
    durationMinutes: number;
    status: string;
    creatorId: string;
    maxPlayers: number;
    isPublic: boolean;
    winnerId: string | null;
    participants: Array<{
      userId: string;
      displayName: string;
      score: number;
      coinsEarned: number;
      finishedAt: Date | null;
    }>;
  },
  viewerId: string,
) {
  return {
    id: challenge.id,
    code: challenge.code,
    subject: challenge.subject,
    questionCount: challenge.questionCount,
    durationMinutes: challenge.durationMinutes,
    status: challenge.status,
    maxPlayers: challenge.maxPlayers,
    isPublic: challenge.isPublic,
    winnerId: challenge.winnerId,
    isCreator: challenge.creatorId === viewerId,
    participants: challenge.participants.map((p) => ({
      userId: p.userId,
      displayName: p.displayName,
      score: p.score,
      coinsEarned: p.coinsEarned,
      finished: Boolean(p.finishedAt),
      isYou: p.userId === viewerId,
    })),
  };
}

export const competeRoutes: FastifyPluginAsync = async (app) => {
  /** Waiting lobbies auto-drop so abandoned public rooms don't linger as ghosts. */
  const LOBBY_TTL_MS = 10 * 60 * 1000;

  async function expireStaleWaitingLobbies() {
    const cutoff = new Date(Date.now() - LOBBY_TTL_MS);
    await prisma.challenge.updateMany({
      where: { status: 'waiting', createdAt: { lt: cutoff } },
      data: { status: 'expired' },
    });
  }

  /** Public waiting lobbies anyone can join. */
  app.get('/challenges/open', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    await expireStaleWaitingLobbies();

    const cutoff = new Date(Date.now() - LOBBY_TTL_MS);
    const lobbies = await prisma.challenge.findMany({
      where: {
        status: 'waiting',
        isPublic: true,
        createdAt: { gte: cutoff },
      },
      include: {
        participants: true,
        creator: { select: { displayName: true, shortId: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    const orphanIds = lobbies
      .filter((c) => !c.participants.some((p) => p.userId === c.creatorId) || c.participants.length === 0)
      .map((c) => c.id);
    if (orphanIds.length > 0) {
      await prisma.challenge.updateMany({
        where: { id: { in: orphanIds } },
        data: { status: 'cancelled' },
      });
    }

    return reply.send({
      success: true,
      data: lobbies
        .filter((c) => {
          const count = c.participants.length;
          const hostStillIn = c.participants.some((p) => p.userId === c.creatorId);
          return hostStillIn && count > 0 && count < c.maxPlayers;
        })
        .map((c) => ({
          id: c.id,
          code: c.code,
          subject: c.subject,
          questionCount: c.questionCount,
          durationMinutes: c.durationMinutes,
          maxPlayers: c.maxPlayers,
          playerCount: c.participants.length,
          hostName: c.creator.displayName,
          hostShortId: c.creator.shortId,
        })),
    });
  });

  app.post('/challenges', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = z
      .object({
        subject: z.enum(['maths', 'english', 'reasoning']),
        questionCount: z.number().int().min(5).max(20).default(10),
        durationMinutes: z.number().int().min(3).max(30).default(5),
        difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
        maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).default(20),
        isPublic: z.boolean().default(true),
      })
      .parse(request.body);

    const questions = await pickQuestionsRelaxed(
      prisma,
      { subject: body.subject, difficulty: body.difficulty },
      body.questionCount,
    );

    if (questions.length === 0) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NOT_ENOUGH_QUESTIONS', message: 'Not enough questions for this challenge' },
      });
    }

    const code = await uniqueCode();
    const user = await prisma.user.findUnique({ where: { id: auth.sub } });
    await ensureUserShortId(auth.sub);

    const challenge = await prisma.challenge.create({
      data: {
        creatorId: auth.sub,
        code,
        subject: body.subject,
        questionCount: body.questionCount,
        durationMinutes: body.durationMinutes,
        difficulty: body.difficulty,
        questionIds: questions.map((q) => q.id),
        maxPlayers: body.maxPlayers,
        isPublic: body.isPublic,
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
      data: lobbyPayload(challenge, auth.sub),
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
      data: lobbyPayload(challenge, auth.sub),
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

    // Drop ghosts older than the public lobby TTL.
    if (Date.now() - challenge.createdAt.getTime() > LOBBY_TTL_MS) {
      await prisma.challenge.update({
        where: { id: challenge.id },
        data: { status: 'expired' },
      });
      return reply.status(410).send({
        success: false,
        error: { code: 'EXPIRED', message: 'This lobby expired — create a new one' },
      });
    }

    const already = challenge.participants.find((p) => p.userId === auth.sub);
    if (already) {
      return reply.send({ success: true, data: { challengeId: challenge.id, code: challenge.code } });
    }

    if (challenge.participants.length >= challenge.maxPlayers) {
      return reply.status(409).send({
        success: false,
        error: {
          code: 'LOBBY_FULL',
          message: `Lobby is full (${challenge.maxPlayers} players max)`,
        },
      });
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

  /** Leave a waiting lobby. Host leave cancels the race for everyone. */
  app.post('/challenges/:code/leave', async (request, reply) => {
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
      return reply.send({ success: true, data: { left: true, cancelled: false } });
    }

    const isHost = challenge.creatorId === auth.sub;
    if (isHost) {
      await prisma.challenge.update({
        where: { id: challenge.id },
        data: { status: 'cancelled' },
      });
      return reply.send({ success: true, data: { left: true, cancelled: true } });
    }

    await prisma.challengeParticipant.deleteMany({
      where: { challengeId: challenge.id, userId: auth.sub },
    });

    const remaining = await prisma.challengeParticipant.count({
      where: { challengeId: challenge.id },
    });
    if (remaining === 0) {
      await prisma.challenge.update({
        where: { id: challenge.id },
        data: { status: 'cancelled' },
      });
    }

    return reply.send({ success: true, data: { left: true, cancelled: remaining === 0 } });
  });

  /** Join a friend's open waiting lobby via their short player ID. */
  app.post('/challenges/invite/:shortId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { shortId } = z.object({ shortId: z.string().min(4).max(8) }).parse(request.params);
    const host = await findUserByShortId(shortId);
    if (!host) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'No player with that ID' },
      });
    }

    const challenge = await prisma.challenge.findFirst({
      where: { creatorId: host.id, status: 'waiting' },
      include: { participants: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_LOBBY', message: `${host.displayName} has no open lobby right now` },
      });
    }

    if (challenge.participants.some((p) => p.userId === auth.sub)) {
      return reply.send({ success: true, data: { challengeId: challenge.id, code: challenge.code } });
    }

    if (challenge.participants.length >= challenge.maxPlayers) {
      return reply.status(409).send({
        success: false,
        error: { code: 'LOBBY_FULL', message: 'Lobby is full' },
      });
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

    if (challenge.participants.length < MIN_PLAYERS) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'NEED_PLAYERS',
          message: `Need at least ${MIN_PLAYERS} players to start`,
        },
      });
    }

    if (challenge.participants.length > challenge.maxPlayers) {
      return reply.status(400).send({
        success: false,
        error: { code: 'TOO_MANY', message: `Max ${challenge.maxPlayers} players` },
      });
    }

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
        // Same ordered list for every player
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

    const finishedAt = new Date();
    await prisma.challengeParticipant.update({
      where: { challengeId_userId: { challengeId: id, userId: auth.sub } },
      data: { score, finishedAt },
    });

    let winnerId = challenge.winnerId;
    let winnerCoins = 0;
    let youWon = false;

    // First to finish wins — lock winner on the earliest submit
    if (!winnerId) {
      winnerId = auth.sub;
      youWon = true;
      winnerCoins = Math.min(50 + challenge.questionCount * 5, 150);

      await prisma.challenge.update({
        where: { id },
        data: { winnerId, status: 'completed' },
      });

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

    const updatedParticipants = await prisma.challengeParticipant.findMany({
      where: { challengeId: id },
    });
    const allFinished = updatedParticipants.every((p) => p.finishedAt);

    if (allFinished && challenge.status !== 'completed') {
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
        winnerCoins: youWon ? winnerCoins : 0,
        youWon,
        allFinished,
        podium: updatedParticipants
          .map((p) => ({
            userId: p.userId,
            displayName: p.displayName,
            score: p.userId === auth.sub ? score : p.score,
            coinsEarned: p.userId === winnerId ? (youWon ? winnerCoins : p.coinsEarned) : p.coinsEarned,
            finishedAt: p.finishedAt?.toISOString() ?? null,
            isYou: p.userId === auth.sub,
            isWinner: p.userId === winnerId,
          }))
          // Race ranking: finished first → top; unfinished last
          .sort((a, b) => {
            if (a.finishedAt && b.finishedAt) {
              return a.finishedAt.localeCompare(b.finishedAt);
            }
            if (a.finishedAt) return -1;
            if (b.finishedAt) return 1;
            return b.score - a.score;
          }),
        results,
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });
};
