import { z } from 'zod';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { awardEconomy, getPlayerSummary, spendCoins } from '../../services/economy.service.js';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.map': 'application/json',
};

const wonderlandSaveSchema = z
  .object({
    version: z.number().optional(),
    coins: z.number().optional(),
    wood: z.number().optional(),
    stone: z.number().optional(),
    flowers: z.number().optional(),
    collected: z.array(z.string()).optional(),
    gardenStyle: z.string().nullable().optional(),
    shopStyle: z.string().nullable().optional(),
    ownedLand: z.array(z.string()).optional(),
    foxTrust: z.number().optional(),
    foxAdopted: z.boolean().optional(),
    summitSeen: z.boolean().optional(),
    distantIslandSeen: z.boolean().optional(),
  })
  .passthrough();

function adventureRoot(): string {
  const here = process.cwd();
  const candidates = [
    path.resolve(here, '../../apps/playcanvas-adventure/dist'),
    path.resolve(here, '../apps/playcanvas-adventure/dist'),
    path.resolve(here, 'apps/playcanvas-adventure/dist'),
  ];
  return candidates.find((dir) => existsSync(dir)) ?? candidates[0];
}

function applyHeaders(reply: FastifyReply) {
  reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
  reply.header('Pragma', 'no-cache');
  reply.header('Cross-Origin-Resource-Policy', 'cross-origin');
}

function sendFile(reply: FastifyReply, filePath: string) {
  applyHeaders(reply);
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    return reply.code(404).send({ error: 'Adventure file missing', filePath });
  }
  const ext = path.extname(filePath).toLowerCase();
  reply.type(MIME[ext] ?? 'application/octet-stream');
  return reply.send(readFileSync(filePath));
}

function safeJoin(root: string, reqPath: string) {
  const cleaned = reqPath.replace(/^\/+/, '');
  const full = path.normalize(path.join(root, cleaned));
  if (!full.startsWith(root)) return null;
  return full;
}

type WorldSettings = { wonderlandV3?: unknown; [k: string]: unknown };

/** Serves PlayCanvas Adventure builds + per-user Wonderland save. */
export async function adventureRoutes(app: FastifyInstance) {
  app.get('/adventure/bellwater/status.json', async (_req, reply) => {
    applyHeaders(reply);
    const index = path.join(adventureRoot(), 'index.html');
    return {
      ready: existsSync(index),
      island: 'wonderland',
      engine: 'playcanvas',
      title: 'Wonderland',
      message: 'Your private island is ready.',
      economy: 'wonderrank-api',
      save: 'per-user',
    };
  });

  app.get('/adventure/bellwater', async (_req, reply) => reply.redirect('/adventure/bellwater/'));

  app.get('/adventure/bellwater/', async (_req, reply) => {
    return sendFile(reply, path.join(adventureRoot(), 'index.html'));
  });

  app.get('/adventure/bellwater/*', async (req, reply) => {
    const star = (req.params as { '*': string })['*'] || '';
    const root = adventureRoot();
    const full = safeJoin(root, star);
    if (!full) return reply.code(400).send({ error: 'Bad path' });
    if (existsSync(full) && statSync(full).isFile()) return sendFile(reply, full);
    return sendFile(reply, path.join(root, 'index.html'));
  });

  /** Per-user Wonderland island memory (coins synced with WonderRank quiz wallet). */
  app.get('/v1/adventure/wonderland', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth) return;

    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      select: { worldSettings: true, displayName: true },
    });
    if (!user) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found' },
      });
    }

    const player = await getPlayerSummary(prisma, auth.sub);
    const settings = (user.worldSettings as WorldSettings | null) ?? {};
    const raw = (settings.wonderlandV3 ?? null) as Record<string, unknown> | null;
    // Quiz / practice coins are the source of truth for the island wallet
    const save = raw
      ? { ...raw, coins: player.coins }
      : { version: 3, coins: player.coins };

    return {
      success: true,
      data: {
        userId: auth.sub,
        displayName: user.displayName,
        wonderrankCoins: player.coins,
        save,
      },
    };
  });

  app.put('/v1/adventure/wonderland', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth) return;

    const parsed = wonderlandSaveSchema.safeParse((req.body as { save?: unknown })?.save);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_SAVE', message: 'Invalid wonderland save' },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      select: { worldSettings: true },
    });
    if (!user) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found' },
      });
    }

    const player = await getPlayerSummary(prisma, auth.sub);
    const nextCoins = typeof parsed.data.coins === 'number' ? parsed.data.coins : player.coins;
    const delta = nextCoins - player.coins;
    if (delta > 0) {
      await awardEconomy(prisma, {
        userId: auth.sub,
        coins: delta,
        xp: 0,
        source: 'wonderland_earn',
        referenceId: `wl-earn-${Date.now()}`,
      });
    } else if (delta < 0) {
      await spendCoins(prisma, {
        userId: auth.sub,
        amount: -delta,
        source: 'wonderland_spend',
        referenceId: `wl-spend-${Date.now()}`,
      });
    }

    const synced = await getPlayerSummary(prisma, auth.sub);
    const prev = (user.worldSettings as WorldSettings | null) ?? {};
    const next: WorldSettings = {
      ...prev,
      wonderlandV3: { ...parsed.data, version: 3, coins: synced.coins },
    };
    await prisma.user.update({
      where: { id: auth.sub },
      data: { worldSettings: next as object },
    });

    return { success: true, data: { ok: true, coins: synced.coins } };
  });
}
