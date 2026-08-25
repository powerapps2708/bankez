import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';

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

    return reply.send({
      success: true,
      data: nodes.map((node) => ({
        id: node.id,
        name: node.name,
        slug: node.slug,
        subject: node.subject,
        mastery: node.mastery[0] ? Math.floor(node.mastery[0].masteryPct) : null,
        questionsSolved: node.mastery[0]?.questionsSolved ?? 0,
      })),
    });
  });
};
