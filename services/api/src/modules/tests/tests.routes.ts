import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { pickQuestionsRelaxed, stripQuestionForClient } from '../../lib/question.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';

export const testsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/tests', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const tests = await prisma.mockTest.findMany({
      where: { isActive: true, isExamMode: true },
      orderBy: { title: 'asc' },
    });

    // Only finished papers count — starting a test creates a score:0 row that
    // must not show as "Done" / Last 0 for exams the user never submitted.
    const attempts = await prisma.testAttempt.findMany({
      where: { userId: auth.sub, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
    });
    const lastByTest = new Map<string, number>();
    const bestByTest = new Map<string, number>();
    const countByTest = new Map<string, number>();
    for (const a of attempts) {
      countByTest.set(a.mockTestId, (countByTest.get(a.mockTestId) ?? 0) + 1);
      if (!lastByTest.has(a.mockTestId)) lastByTest.set(a.mockTestId, a.score);
      const best = bestByTest.get(a.mockTestId);
      if (best === undefined || a.score > best) bestByTest.set(a.mockTestId, a.score);
    }

    return reply.send({
      success: true,
      data: tests.map((t) => {
        const attemptsCount = countByTest.get(t.id) ?? 0;
        return {
          id: t.id,
          title: t.title,
          examType: t.examType,
          durationMinutes: t.durationMinutes,
          totalQuestions: t.totalQuestions,
          negativeMarking: t.negativeMarking,
          lastScore: lastByTest.get(t.id) ?? null,
          bestScore: bestByTest.get(t.id) ?? null,
          attemptsCount,
          completed: attemptsCount > 0,
        };
      }),
    });
  });

  app.post('/tests/:id/start', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = request.params as { id: string };
    const test = await prisma.mockTest.findFirst({
      where: { id, isActive: true },
      include: {
        questions: { include: { question: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!test) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Test not found' },
      });
    }

    let questions = test.questions.map((mq) => mq.question);
    if (questions.length === 0) {
      const sections = (test.sections as Record<string, number> | null) ?? {
        maths: test.totalQuestions,
      };
      const attached: { questionId: string; sortOrder: number }[] = [];
      const used = new Set<string>();
      for (const [subject, count] of Object.entries(sections)) {
        const picks = await pickQuestionsRelaxed(
          prisma,
          { subject },
          count,
          [...used],
        );
        for (const q of picks) {
          if (used.has(q.id)) continue;
          used.add(q.id);
          questions.push(q);
          attached.push({ questionId: q.id, sortOrder: attached.length + 1 });
        }
      }
      if (questions.length === 0) {
        questions = await pickQuestionsRelaxed(prisma, {}, test.totalQuestions);
        for (const q of questions) {
          attached.push({ questionId: q.id, sortOrder: attached.length + 1 });
        }
      }
      if (attached.length > 0) {
        await prisma.mockTestQuestion.createMany({ data: attached.map((row) => ({ ...row, mockTestId: test.id })) });
      }
    }

    if (questions.length === 0) {
      return reply.status(503).send({
        success: false,
        error: { code: 'NO_QUESTIONS', message: 'Not enough questions to start this test' },
      });
    }

    const attempt = await prisma.testAttempt.create({
      data: {
        userId: auth.sub,
        mockTestId: test.id,
        answers: [],
        score: 0,
        startedAt: new Date(),
        sessionType: 'exam',
      },
    });

    return reply.send({
      success: true,
      data: {
        attemptId: attempt.id,
        testId: test.id,
        title: test.title,
        durationMinutes: test.durationMinutes,
        negativeMarking: test.negativeMarking,
        sessionType: 'exam',
        questions: questions.map(stripQuestionForClient),
      },
    });
  });

  app.post('/tests/:id/submit', async (request, reply) => {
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
    if (cached) return reply.send(cached);

    const { id } = request.params as { id: string };
    const body = z
      .object({
        attemptId: z.string().uuid(),
        answers: z.array(
          z.object({
            questionId: z.string().uuid(),
            selectedOption: z.number().int().min(0).max(3),
          }),
        ),
      })
      .parse(request.body);

    const test = await prisma.mockTest.findFirst({
      where: { id },
      include: { questions: { include: { question: true } } },
    });

    const attempt = await prisma.testAttempt.findFirst({
      where: { id: body.attemptId, userId: auth.sub, mockTestId: id, completedAt: null },
    });

    if (!test || !attempt) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Attempt not found' },
      });
    }

    const qMap = new Map(test.questions.map((mq) => [mq.questionId, mq.question]));
    let score = 0;
    let correct = 0;
    let wrong = 0;
    const sectionScores: Record<string, { correct: number; total: number; score: number }> = {};
    const items: Array<{
      questionId: string;
      questionText: string;
      options: string[];
      selectedOption: number;
      correctAnswer: number;
      isCorrect: boolean;
      explanation: string | null;
      subject: string;
    }> = [];

    for (const ans of body.answers) {
      const q = qMap.get(ans.questionId);
      if (!q) continue;

      const isCorrect = ans.selectedOption === q.correctAnswer;
      if (!sectionScores[q.subject]) sectionScores[q.subject] = { correct: 0, total: 0, score: 0 };
      sectionScores[q.subject].total += 1;

      if (isCorrect) {
        score += 1;
        correct += 1;
        sectionScores[q.subject].correct += 1;
        sectionScores[q.subject].score += 1;
      } else if (ans.selectedOption >= 0) {
        wrong += 1;
        score -= test.negativeMarking;
        sectionScores[q.subject].score -= test.negativeMarking;
      }

      // Exam scores stay on the attempt — they must NOT pollute Practice / skill-tree mastery.

      items.push({
        questionId: q.id,
        questionText: q.questionText,
        options: q.options as string[],
        selectedOption: ans.selectedOption,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
        subject: q.subject,
      });
    }

    await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        answers: body.answers,
        score,
        sectionScores,
        completedAt: new Date(),
      },
    });

    const response = {
      success: true,
      data: {
        testId: test.id,
        title: test.title,
        score: Math.max(0, score),
        total: test.totalQuestions,
        correct,
        wrong,
        sectionScores,
        items,
      },
    };

    await storeIdempotencyResponse(auth.sub, idempotencyKey, response);
    return reply.send(response);
  });
};
