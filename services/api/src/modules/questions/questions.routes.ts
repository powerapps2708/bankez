import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';

const ListQuerySchema = z.object({
  subject: z.enum(['maths', 'english', 'reasoning']).optional(),
  topic: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

function toPublicQuestion(q: {
  id: string;
  questionText: string;
  options: unknown;
  subject: string;
  topic: string;
  examBody: string | null;
  examYear: number | null;
  difficulty: string;
  explanation: string | null;
}) {
  return {
    id: q.id,
    questionText: q.questionText,
    options: q.options as string[],
    subject: q.subject,
    topic: q.topic,
    examBody: q.examBody ?? undefined,
    examYear: q.examYear ?? undefined,
    difficulty: q.difficulty,
    explanation: q.explanation ?? undefined,
  };
}

export const questionsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/questions', async (request, reply) => {
    requireAuth(request, reply);
    if (reply.sent) return;

    const query = ListQuerySchema.parse(request.query);
    const skip = (query.page - 1) * query.limit;

    const where = {
      isActive: true,
      ...(query.subject ? { subject: query.subject } : {}),
      ...(query.topic ? { topic: query.topic } : {}),
      ...(query.difficulty ? { difficulty: query.difficulty } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.question.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'asc' },
      }),
      prisma.question.count({ where }),
    ]);

    return reply.send({
      success: true,
      data: items.map(toPublicQuestion),
      meta: { page: query.page, limit: query.limit, total },
    });
  });
};
