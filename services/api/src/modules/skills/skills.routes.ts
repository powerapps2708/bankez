import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Skill tree must reflect what THIS user practiced — never exam bleed
 * and never leftover mastery from another mode.
 */
export const skillsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/skills/tree/:subject', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { subject } = request.params as { subject: string };

    const nodes = await prisma.skillNode.findMany({
      where: { subject },
      orderBy: { sortOrder: 'asc' },
      include: {
        mastery: { where: { userId: auth.sub }, take: 1 },
      },
    });

    const practiceSessions = await prisma.gameSession.findMany({
      where: { userId: auth.sub, sessionType: 'practice' },
      select: { answers: true },
    });

    type Response = { questionId: string; isCorrect?: boolean };
    const responses: Response[] = [];
    for (const session of practiceSessions) {
      const state = session.answers as { responses?: Response[] } | null;
      for (const r of state?.responses ?? []) {
        if (r.questionId) responses.push(r);
      }
    }

    const practicedByTopic = new Map<string, { solved: number; correct: number }>();
    if (responses.length > 0) {
      const qs = await prisma.question.findMany({
        where: {
          id: { in: [...new Set(responses.map((r) => r.questionId))] },
          subject,
        },
        select: { id: true, topic: true },
      });
      const topicById = new Map(qs.map((q) => [q.id, q.topic]));
      for (const r of responses) {
        const topic = topicById.get(r.questionId);
        if (!topic) continue;
        const cur = practicedByTopic.get(topic) ?? { solved: 0, correct: 0 };
        cur.solved += 1;
        if (r.isCorrect) cur.correct += 1;
        practicedByTopic.set(topic, cur);
      }
    }

    return reply.send({
      success: true,
      data: nodes.map((node) => {
        const practiced = practicedByTopic.get(node.slug);
        if (!practiced || practiced.solved === 0) {
          return {
            id: node.id,
            name: node.name,
            slug: node.slug,
            subject: node.subject,
            mastery: null,
            questionsSolved: 0,
          };
        }

        // Prefer stored practice mastery only when this topic was practiced;
        // otherwise derive a simple ratio from practice answers alone.
        const row = node.mastery[0];
        const mastery =
          row && row.questionsSolved > 0
            ? Math.floor(row.masteryPct)
            : Math.round((practiced.correct / practiced.solved) * 100);

        return {
          id: node.id,
          name: node.name,
          slug: node.slug,
          subject: node.subject,
          mastery,
          questionsSolved: practiced.solved,
        };
      }),
    });
  });
};
