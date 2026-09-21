import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { computeContentHash } from '../../lib/question.service.js';
import { runGenerationBatch } from '../../content/batches/runBatch.js';
import { CURRICULUM, isValidTopic } from '../../content/curriculum.js';
import { normalizeQuestionText } from '../../content/dedupe.js';

function requireAdminKey(
  request: { headers: Record<string, unknown> },
  reply: { status: (c: number) => { send: (b: unknown) => unknown } },
) {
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
  solution: z.string().optional(),
  subtopic: z.string().optional(),
  examBody: z.string().optional(),
  examYear: z.number().int().optional(),
  paperLabel: z.string().optional(),
  questionNumber: z.number().int().optional(),
  status: z.enum(['draft', 'validated', 'rejected', 'needs_review']).default('draft'),
});

const ImportSchema = z.object({
  questions: z.array(ImportQuestionSchema).min(1).max(500),
});

const PatchSchema = z.object({
  questionText: z.string().min(1).optional(),
  options: z.array(z.string()).min(2).max(6).optional(),
  correctAnswer: z.number().int().min(0).optional(),
  explanation: z.string().nullable().optional(),
  solution: z.string().nullable().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  subtopic: z.string().nullable().optional(),
  status: z.enum(['draft', 'validated', 'rejected', 'needs_review']).optional(),
  isActive: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});

const BatchSchema = z.object({
  subject: z.enum(['maths', 'english', 'reasoning']),
  topic: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  count: z.number().int().min(1).max(100).default(20),
  seed: z.number().int().optional(),
});

export const adminRoutes: FastifyPluginAsync = async (app) => {
  app.get('/curriculum', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    return reply.send({ success: true, data: CURRICULUM });
  });

  app.get('/questions', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;

    const q = request.query as Record<string, string | undefined>;
    const page = Number(q.page ?? 1);
    const limit = Math.min(Number(q.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(q.subject ? { subject: q.subject } : {}),
      ...(q.topic ? { topic: q.topic } : {}),
      ...(q.difficulty ? { difficulty: q.difficulty } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.search
        ? { questionText: { contains: q.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.question.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          questionText: true,
          options: true,
          correctAnswer: true,
          explanation: true,
          solution: true,
          subject: true,
          topic: true,
          subtopic: true,
          difficulty: true,
          status: true,
          sourceType: true,
          sourceReference: true,
          examBody: true,
          examYear: true,
          paperLabel: true,
          questionNumber: true,
          isActive: true,
          batchId: true,
          createdAt: true,
        },
      }),
      prisma.question.count({ where }),
    ]);

    return reply.send({
      success: true,
      data: items,
      meta: { page, limit, total },
    });
  });

  app.patch('/questions/:id', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const { id } = request.params as { id: string };
    const body = PatchSchema.parse(request.body);

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Question not found' },
      });
    }

    const questionText = body.questionText ?? existing.questionText;
    const options = (body.options ?? existing.options) as string[];
    const contentHash =
      body.questionText || body.options
        ? computeContentHash(questionText, options)
        : undefined;

    const updated = await prisma.question.update({
      where: { id },
      data: {
        ...body,
        ...(contentHash ? { contentHash, normalizedText: normalizeQuestionText(questionText) } : {}),
        ...(body.tags ? { tags: body.tags } : {}),
      },
    });

    return reply.send({ success: true, data: updated });
  });

  app.delete('/questions/:id', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const { id } = request.params as { id: string };
    await prisma.question.update({
      where: { id },
      data: { isActive: false, status: 'rejected' },
    });
    return reply.send({ success: true, data: { id, deleted: true } });
  });

  app.post('/questions/:id/approve', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const { id } = request.params as { id: string };
    const updated = await prisma.question.update({
      where: { id },
      data: { status: 'validated', isActive: true },
    });
    return reply.send({ success: true, data: updated });
  });

  app.post('/questions/:id/reject', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const { id } = request.params as { id: string };
    const updated = await prisma.question.update({
      where: { id },
      data: { status: 'rejected', isActive: false },
    });
    return reply.send({ success: true, data: updated });
  });

  app.post('/batches', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const body = BatchSchema.parse(request.body);
    if (!isValidTopic(body.subject, body.topic)) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_TOPIC', message: 'Topic not in curriculum' },
      });
    }
    try {
      const report = await runGenerationBatch(body);
      return reply.send({ success: true, data: report });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'BATCH_FAILED', message: (err as Error).message },
      });
    }
  });

  app.get('/batches', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;
    const items = await prisma.generationBatch.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return reply.send({ success: true, data: items });
  });

  app.post('/questions/import', async (request, reply) => {
    if (!requireAdminKey(request, reply)) return;

    const body = ImportSchema.parse(request.body);
    let imported = 0;
    let skipped = 0;

    for (const q of body.questions) {
      if (!isValidTopic(q.subject, q.topic)) {
        skipped++;
        continue;
      }
      const contentHash = computeContentHash(q.questionText, q.options);
      try {
        await prisma.question.create({
          data: {
            questionText: q.questionText,
            options: q.options,
            correctAnswer: q.correctAnswer,
            subject: q.subject,
            topic: q.topic,
            subtopic: q.subtopic,
            difficulty: q.difficulty,
            explanation: q.explanation,
            solution: q.solution,
            examBody: q.examBody,
            examYear: q.examYear,
            paperLabel: q.paperLabel,
            questionNumber: q.questionNumber,
            contentHash,
            normalizedText: normalizeQuestionText(q.questionText),
            status: q.status,
            sourceType: 'imported',
            sourceReference: 'Admin import',
            isActive: q.status === 'validated',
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
          include: {
            question: {
              select: {
                id: true,
                questionText: true,
                subject: true,
                examBody: true,
                examYear: true,
                status: true,
              },
            },
          },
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
