import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { computeContentHash } from '../../lib/question.service.js';

function requireAdminKey(request: { headers: Record<string, unknown> }, reply: { status: (c: number) => { send: (b: unknown) => unknown } }) {
  const expected = process.env.ADMIN_API_KEY ?? 'dev-admin-key';
  const provided = request.headers['x-admin-key'];
  if (provided !== expected) {
    reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid admin key' },
    });
    return false;
  }
  return true;
}

const ImportQuestionSchema = z.object({
  questionText: z.string().min(1),
  options: z.array(z.string()).min(2).max(6),
  correctAnswer: z.number().int().min(0),
  subject: z.enum(['maths', 'english', 'reasoning']),
  topic: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  explanation: z.string().optional(),
  examBody: z.string().optional(),
  examYear: z.number().int().optional(),
  paperLabel: z.string().optional(),
  questionNumber: z.number().int().optional(),
});

const ImportSchema = z.object({
  questions: z.array(ImportQuestionSchema).min(1).max(500),
});

export const adminRoutes: FastifyPluginAsync = async (app) => {
  app.get('/questions', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;

    const page = Number((request.query as { page?: string }).page ?? 1);
    const limit = Math.min(Number((request.query as { limit?: string }).limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.question.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          questionText: true,
          subject: true,
          topic: true,
          difficulty: true,
          examBody: true,
          examYear: true,
          paperLabel: true,
          questionNumber: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.question.count(),
    ]);

    return reply.send({
      success: true,
      data: items,
      meta: { page, limit, total },
    });
  });

  app.post('/questions/import', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;

    const body = ImportSchema.parse(request.body);
    let imported = 0;
    let skipped = 0;

    for (const q of body.questions) {
      const contentHash = computeContentHash(q.questionText, q.options);
      try {
        await prisma.question.create({
          data: {
            questionText: q.questionText,
            options: q.options,
            correctAnswer: q.correctAnswer,
            subject: q.subject,
            topic: q.topic,
            difficulty: q.difficulty,
            explanation: q.explanation,
            examBody: q.examBody,
            examYear: q.examYear,
            paperLabel: q.paperLabel,
            questionNumber: q.questionNumber,
            contentHash,
            isActive: true,
          },
        });
        imported++;
      } catch {
        skipped++;
      }
    }

    return reply.send({
      success: true,
      data: { imported, skipped, total: body.questions.length },
    });
  });

  app.get('/missions/today', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const mission = await prisma.dailyMission.findFirst({
      where: {
        scheduledDate: { gte: today, lt: tomorrow },
      },
      include: {
        questions: {
          include: { question: { select: { id: true, questionText: true, subject: true, examBody: true, examYear: true } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return reply.send({
      success: true,
      data: mission
        ? {
            id: mission.id,
            title: mission.title,
            missionDate: mission.scheduledDate.toISOString(),
            questionCount: mission.questions.length,
            questions: mission.questions.map((mq) => mq.question),
          }
        : null,
    });
  });
};
