import type { FastifyInstance, FastifyReply } from 'fastify';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pck': 'application/octet-stream',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.css': 'text/css; charset=utf-8',
};

function exportRoot(): string {
  const here = process.cwd();
  const candidates = [
    path.resolve(here, '../../apps/godot-islands/export/web'),
    path.resolve(here, '../apps/godot-islands/export/web'),
    path.resolve(here, 'apps/godot-islands/export/web'),
  ];
  return candidates.find((dir) => existsSync(dir)) ?? candidates[0];
}

function applyIslandHeaders(reply: FastifyReply, _filePath?: string) {
  reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
  reply.header('Pragma', 'no-cache');
}

function sendFromExport(reply: FastifyReply, filePath: string) {
  applyIslandHeaders(reply, filePath);
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    return reply.code(404).send({ error: 'Island file missing' });
  }
  const ext = path.extname(filePath).toLowerCase();
  reply.type(MIME[ext] ?? 'application/octet-stream');
  return reply.send(readFileSync(filePath));
}

export async function islandsRoutes(app: FastifyInstance) {
  app.get('/islands/rainy/status.json', async (_req, reply) => {
    applyIslandHeaders(reply);
    const index = path.join(exportRoot(), 'index.html');
    return { ready: existsSync(index), island: 'rainy' };
  });

  app.get('/islands/rainy', async (_req, reply) => reply.redirect('/islands/rainy/'));

  app.get('/islands/rainy/', async (_req, reply) => {
    return sendFromExport(reply, path.join(exportRoot(), 'index.html'));
  });

  app.get('/islands/rainy/:file', async (req, reply) => {
    const file = path.basename((req.params as { file: string }).file);
    return sendFromExport(reply, path.join(exportRoot(), file));
  });
}
