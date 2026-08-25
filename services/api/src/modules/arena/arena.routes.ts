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

function mapParticipant(p: {
  userId: string;
  displayName: string;
  ready: boolean;
  score: number;
  coinsEarned: number;
  finishedAt: Date | null;
}) {
  return {
    userId: p.userId,
    displayName: p.displayName,
    ready: p.ready,
    score: p.score,
    coinsEarned: p.coinsEarned,
    finished: Boolean(p.finishedAt),
  };
}

function mapSession(
  session: {
    id: string;
    status: string;
    gameModeSlug: string;
    subject: string;
    questionCount: number;
    durationMinutes: number;
    hostId: string;
    participants: Array<{
      userId: string;
      displayName: string;
      ready: boolean;
      score: number;
      coinsEarned: number;
      finishedAt: Date | null;
    }>;
  },
  viewerId: string,
) {
  return {
    id: session.id,
    status: session.status,
    gameModeSlug: session.gameModeSlug,
    subject: session.subject,
    questionCount: session.questionCount,
    durationMinutes: session.durationMinutes,
    isHost: session.hostId === viewerId,
    participants: session.participants.map((p) => ({
      ...mapParticipant(p),
      isYou: p.userId === viewerId,
    })),
  };
}

async function ensureArena(ownerId: string) {
  return prisma.arena.upsert({
    where: { ownerId },
    create: { ownerId },
    update: {},
  });
}

async function pickQuestions(subject: string, count: number, difficulty?: string | null) {
  return prisma.question.findMany({
    where: {
      isActive: true,
      subject,
      ...(difficulty ? { difficulty } : {}),
    },
    take: count,
    orderBy: { createdAt: 'desc' },
  });
}

export const arenaRoutes: FastifyPluginAsync = async (app) => {
  app.get('/arena/me', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const arena = await ensureArena(auth.sub);
    const activeSession = await prisma.arenaSession.findFirst({
      where: { arenaId: arena.id, status: { in: ['lobby', 'active'] } },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    const owner = await prisma.user.findUnique({ where: { id: auth.sub } });

    return reply.send({
      success: true,
      data: {
        arena: {
          id: arena.id,
          ownerId: arena.ownerId,
          ownerName: owner?.displayName ?? 'Player',
          visibility: arena.visibility,
          gameModeSlug: arena.gameModeSlug,
          subject: arena.subject,
          questionCount: arena.questionCount,
          durationMinutes: arena.durationMinutes,
          difficulty: arena.difficulty,
          maxPlayers: arena.maxPlayers,
          isOwner: true,
        },
        activeSession: activeSession ? mapSession(activeSession, auth.sub) : null,
      },
    });
  });

  app.get('/arena/owner/:ownerId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { ownerId } = z.object({ ownerId: z.string().uuid() }).parse(request.params);
    const arena = await ensureArena(ownerId);

    if (arena.visibility === 'locked' && ownerId !== auth.sub) {
      return reply.status(403).send({
        success: false,
        error: { code: 'ARENA_LOCKED', message: 'This arena is locked' },
      });
    }

    const owner = await prisma.user.findUnique({ where: { id: ownerId } });
    const activeSession = await prisma.arenaSession.findFirst({
      where: { arenaId: arena.id, status: { in: ['lobby', 'active'] } },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({
      success: true,
      data: {
        arena: {
          id: arena.id,
          ownerId: arena.ownerId,
          ownerName: owner?.displayName ?? 'Player',
          visibility: arena.visibility,
          gameModeSlug: arena.gameModeSlug,
          subject: arena.subject,
          questionCount: arena.questionCount,
          durationMinutes: arena.durationMinutes,
          difficulty: arena.difficulty,
          maxPlayers: arena.maxPlayers,
          isOwner: ownerId === auth.sub,
        },
        activeSession: activeSession ? mapSession(activeSession, auth.sub) : null,
      },
    });
  });

  app.patch('/arena/me', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const body = z
      .object({
        visibility: z.enum(['open', 'friends', 'invite', 'locked']).optional(),
        gameModeSlug: z.enum(['speed-run', 'survival', 'standard']).optional(),
        subject: z.enum(['maths', 'english', 'reasoning']).optional(),
        questionCount: z.number().int().min(5).max(20).optional(),
        durationMinutes: z.number().int().min(3).max(15).optional(),
        difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
      })
      .parse(request.body);

    const arena = await ensureArena(auth.sub);
    const updated = await prisma.arena.update({
      where: { id: arena.id },
      data: body,
    });

    const owner = await prisma.user.findUnique({ where: { id: auth.sub } });

    return reply.send({
      success: true,
      data: {
        id: updated.id,
        ownerId: updated.ownerId,
        ownerName: owner?.displayName ?? 'Player',
        visibility: updated.visibility,
        gameModeSlug: updated.gameModeSlug,
        subject: updated.subject,
        questionCount: updated.questionCount,
        durationMinutes: updated.durationMinutes,
        difficulty: updated.difficulty,
        maxPlayers: updated.maxPlayers,
        isOwner: true,
      },
    });
  });

  app.post('/arena/me/lobby', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const arena = await ensureArena(auth.sub);

    const existing = await prisma.arenaSession.findFirst({
      where: { arenaId: arena.id, status: 'lobby' },
      include: { participants: true },
    });

    if (existing) {
      const joined = existing.participants.find((p) => p.userId === auth.sub);
      if (!joined) {
        const user = await prisma.user.findUnique({ where: { id: auth.sub } });
        await prisma.arenaParticipant.create({
          data: {
            sessionId: existing.id,
            userId: auth.sub,
            displayName: user?.displayName ?? 'Player',
          },
        });
      }

      const session = await prisma.arenaSession.findUnique({
        where: { id: existing.id },
        include: { participants: { orderBy: { joinedAt: 'asc' } } },
      });

      return reply.send({
        success: true,
        data: mapSession(session!, auth.sub),
      });
    }

    const questions = await pickQuestions(arena.subject, arena.questionCount, arena.difficulty);
    if (questions.length < arena.questionCount) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NOT_ENOUGH_QUESTIONS', message: 'Not enough questions' },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: auth.sub } });

    const session = await prisma.arenaSession.create({
      data: {
        arenaId: arena.id,
        hostId: auth.sub,
        gameModeSlug: arena.gameModeSlug,
        subject: arena.subject,
        questionCount: arena.questionCount,
        durationMinutes: arena.durationMinutes,
        questionIds: questions.map((q) => q.id),
        participants: {
          create: {
            userId: auth.sub,
            displayName: user?.displayName ?? 'Player',
            ready: true,
          },
        },
      },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    return reply.send({
      success: true,
      data: mapSession(session, auth.sub),
    });
  });

  app.post('/arena/sessions/:id/join', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { arena: true, participants: true },
    });

    if (!session || session.status !== 'lobby') {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Lobby not available' },
      });
    }

    if (session.arena.visibility === 'locked' && session.arena.ownerId !== auth.sub) {
      return reply.status(403).send({
        success: false,
        error: { code: 'ARENA_LOCKED', message: 'Arena is locked' },
      });
    }

    if (session.participants.length >= session.arena.maxPlayers) {
      return reply.status(409).send({
        success: false,
        error: { code: 'LOBBY_FULL', message: 'Arena lobby is full' },
      });
    }

    const existing = session.participants.find((p) => p.userId === auth.sub);
    if (!existing) {
      const user = await prisma.user.findUnique({ where: { id: auth.sub } });
      await prisma.arenaParticipant.create({
        data: {
          sessionId: id,
          userId: auth.sub,
          displayName: user?.displayName ?? 'Player',
        },
      });
    }

    const updated = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    return reply.send({
      success: true,
      data: mapSession(updated!, auth.sub),
    });
  });

  app.get('/arena/sessions/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    if (!session) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Session not found' },
      });
    }

    return reply.send({
      success: true,
      data: mapSession(session, auth.sub),
    });
  });

  app.post('/arena/sessions/:id/ready', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z.object({ ready: z.boolean() }).parse(request.body);

    const participant = await prisma.arenaParticipant.findUnique({
      where: { sessionId_userId: { sessionId: id, userId: auth.sub } },
    });

    if (!participant) {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_IN_LOBBY', message: 'Join the lobby first' },
      });
    }

    await prisma.arenaParticipant.update({
      where: { sessionId_userId: { sessionId: id, userId: auth.sub } },
      data: { ready: body.ready },
    });

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    return reply.send({
      success: true,
      data: mapSession(session!, auth.sub),
    });
  });

  app.post('/arena/sessions/:id/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { arena: true, participants: true },
    });

    if (!session || session.status !== 'lobby') {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Lobby not found' },
      });
    }

    if (session.hostId !== auth.sub && session.arena.ownerId !== auth.sub) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Only the arena owner can start' },
      });
    }

    if (session.participants.length < 2) {
      return reply.status(400).send({
        success: false,
        error: { code: 'NEED_PLAYERS', message: 'Need at least 2 players' },
      });
    }

    const allReady = session.participants.every((p) => p.ready);
    if (!allReady) {
      return reply.status(400).send({
        success: false,
        error: { code: 'NOT_ALL_READY', message: 'All players must be ready' },
      });
    }

    await prisma.arenaSession.update({
      where: { id },
      data: { status: 'active', startedAt: new Date() },
    });

    const updated = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    return reply.send({
      success: true,
      data: mapSession(updated!, auth.sub),
    });
  });

  app.post('/arena/sessions/:id/play', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: true, arena: true },
    });

    if (!session || session.status !== 'active') {
      return reply.status(409).send({
        success: false,
        error: { code: 'NOT_ACTIVE', message: 'Arena match has not started' },
      });
    }

    if (!session.participants.some((p) => p.userId === auth.sub)) {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_IN_LOBBY', message: 'Not in this arena session' },
      });
    }

    const questionIds = session.questionIds as string[];
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    const ordered = questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter(Boolean) as typeof questions;

    const gameSession = await prisma.gameSession.create({
      data: {
        userId: auth.sub,
        sessionType: 'arena',
        referenceId: session.id,
        answers: {
          sessionType: 'arena',
          arenaSessionId: session.id,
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
        sessionId: gameSession.id,
        arenaSessionId: session.id,
        title: `${session.arena.ownerId === auth.sub ? 'Your' : 'Arena'} Speed Run`,
        sessionType: 'arena',
        gameModeSlug: session.gameModeSlug,
        durationMinutes: session.durationMinutes,
        questions: ordered.map(stripQuestion),
      },
    });
  });

  app.post('/arena/sessions/:id/submit', async (request, reply) => {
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
        gameSessionId: z.string().uuid(),
        answers: z.array(
          z.object({
            questionId: z.string().uuid(),
            selectedOption: z.number().int().min(0).max(5),
          }),
        ),
      })
      .parse(request.body);

    const session = await prisma.arenaSession.findUnique({
      where: { id },
      include: { participants: true, arena: true },
    });

    if (!session) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Session not found' },
      });
    }

    const participant = session.participants.find((p) => p.userId === auth.sub);
    if (!participant) {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_IN_LOBBY', message: 'Not in this arena session' },
      });
    }

    if (participant.finishedAt) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_SUBMITTED', message: 'Already submitted' },
      });
    }

    const questionIds = session.questionIds as string[];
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

    await prisma.arenaParticipant.update({
      where: { sessionId_userId: { sessionId: id, userId: auth.sub } },
      data: { score, finishedAt: new Date() },
    });

    const updatedParticipants = await prisma.arenaParticipant.findMany({
      where: { sessionId: id },
    });

    const allFinished = updatedParticipants.every((p) => p.finishedAt);
    let winnerId: string | null = null;
    let winnerCoins = 0;

    if (allFinished) {
      const maxScore = Math.max(...updatedParticipants.map((p) => p.score));
      const winners = updatedParticipants.filter((p) => p.score === maxScore);
      winnerId = winners[0]?.userId ?? null;
      winnerCoins = Math.min(80 + session.questionCount * 8, 200);

      if (winnerId) {
        await prisma.arenaParticipant.update({
          where: { sessionId_userId: { sessionId: id, userId: winnerId } },
          data: { coinsEarned: winnerCoins },
        });

        await awardEconomy(prisma, {
          userId: winnerId,
          coins: winnerCoins,
          xp: 40,
          source: 'arena_win',
          referenceId: id,
          idempotencyKey: idempotencyKey ?? undefined,
        });
      }

      await prisma.arenaSession.update({
        where: { id },
        data: { status: 'completed', completedAt: new Date() },
      });
    }

    const responseBody = {
      success: true,
      data: {
        arenaSessionId: id,
        score,
        total: questionIds.length,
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
