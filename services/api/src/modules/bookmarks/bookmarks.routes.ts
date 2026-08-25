import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';

const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

function toBookmarkItem(row: {
  questionId: string;
  createdAt: Date;
  question: {
    id: string;
    questionText: string;
    options: unknown;
    subject: string;
    topic: string;
    difficulty: string;
    explanation: string | null;
  };
}) {
  return {
    questionId: row.questionId,
    bookmarkedAt: row.createdAt.toISOString(),
    question: {
      id: row.question.id,
      questionText: row.question.questionText,
      options: row.question.options as string[],
      subject: row.question.subject,
      topic: row.question.topic,
      difficulty: row.question.difficulty,
      explanation: row.question.explanation ?? undefined,
    },
  };
}

export const bookmarksRoutes: FastifyPluginAsync = async (app) => {
  app.get('/bookmarks', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const query = ListQuerySchema.parse(request.query);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.bookmark.findMany({
        where: { userId: auth.sub },
        include: {
          question: {
            select: {
              id: true,
              questionText: true,
              options: true,
              subject: true,
              topic: true,
              difficulty: true,
              explanation: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.bookmark.count({ where: { userId: auth.sub } }),
    ]);

    return reply.send({
      success: true,
      data: items.map(toBookmarkItem),
      meta: { page: query.page, limit: query.limit, total },
    });
  });

  app.get('/bookmarks/ids', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const rows = await prisma.bookmark.findMany({
      where: { userId: auth.sub },
      select: { questionId: true },
    });

    return reply.send({
      success: true,
      data: { questionIds: rows.map((r) => r.questionId) },
    });
  });

  app.post('/bookmarks/:questionId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { questionId } = z.object({ questionId: z.string().uuid() }).parse(request.params);

    const question = await prisma.question.findFirst({
      where: { id: questionId, isActive: true },
    });

    if (!question) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Question not found' },
      });
    }

    await prisma.bookmark.upsert({
      where: {
        userId_questionId: { userId: auth.sub, questionId },
      },
      create: { userId: auth.sub, questionId },
      update: {},
    });

    return reply.send({
      success: true,
      data: { questionId, bookmarked: true },
    });
  });

  app.delete('/bookmarks/:questionId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { questionId } = z.object({ questionId: z.string().uuid() }).parse(request.params);

    await prisma.bookmark.deleteMany({
      where: { userId: auth.sub, questionId },
    });

    return reply.send({
      success: true,
      data: { questionId, bookmarked: false },
    });
  });
};
