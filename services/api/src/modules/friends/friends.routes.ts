import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  acceptFriend,
  listFriends,
  removeFriend,
  requestFriend,
} from '../../services/friends.service.js';

export const friendsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/friends', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const friends = await listFriends(prisma, auth.sub);
    return reply.send({ success: true, data: { friends } });
  });

  app.post('/friends/request', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { friendId } = z.object({ friendId: z.string().uuid() }).parse(request.body);

    try {
      const result = await requestFriend(prisma, auth.sub, friendId);
      return reply.send({ success: true, data: result });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'NOT_FOUND') {
        return reply.status(404).send({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Player not found' },
        });
      }
      if (code === 'SELF_FRIEND') {
        return reply.status(400).send({
          success: false,
          error: { code: 'SELF_FRIEND', message: 'Cannot add yourself' },
        });
      }
      if (code === 'ALREADY_FRIENDS') {
        return reply.status(409).send({
          success: false,
          error: { code: 'ALREADY_FRIENDS', message: 'Already friends' },
        });
      }
      if (code === 'ALREADY_REQUESTED') {
        return reply.status(409).send({
          success: false,
          error: { code: 'ALREADY_REQUESTED', message: 'Request already sent' },
        });
      }
      throw err;
    }
  });

  app.post('/friends/:friendshipId/accept', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { friendshipId } = z.object({ friendshipId: z.string().uuid() }).parse(request.params);

    try {
      const result = await acceptFriend(prisma, auth.sub, friendshipId);
      return reply.send({ success: true, data: result });
    } catch {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Friend request not found' },
      });
    }
  });

  app.delete('/friends/:friendshipId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { friendshipId } = z.object({ friendshipId: z.string().uuid() }).parse(request.params);

    try {
      await removeFriend(prisma, auth.sub, friendshipId);
      return reply.send({ success: true, data: { removed: friendshipId } });
    } catch {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Friendship not found' },
      });
    }
  });
};
