import type { FastifyPluginAsync } from 'fastify';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({
    status: 'ok',
    service: 'wonderrank-api',
    phase: 1,
    timestamp: new Date().toISOString(),
  }));
};
