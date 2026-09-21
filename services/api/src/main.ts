import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { healthRoutes } from './modules/health/health.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { homeRoutes } from './modules/home/home.routes.js';
import { questionsRoutes } from './modules/questions/questions.routes.js';
import { practiceRoutes } from './modules/practice/practice.routes.js';
import { missionsRoutes } from './modules/missions/missions.routes.js';
import { skillsRoutes } from './modules/skills/skills.routes.js';
import { questsRoutes } from './modules/quests/quests.routes.js';
import { testsRoutes } from './modules/tests/tests.routes.js';
import { bookmarksRoutes } from './modules/bookmarks/bookmarks.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { worldsRoutes } from './modules/worlds/worlds.routes.js';
import { characterRoutes } from './modules/character/character.routes.js';
import { competeRoutes } from './modules/compete/compete.routes.js';
import { myWorldRoutes } from './modules/my-world/my-world.routes.js';
import { arenaRoutes } from './modules/arena/arena.routes.js';
import { rewardsRoutes } from './modules/rewards/rewards.routes.js';
import { arcadeRoutes } from './modules/arcade/arcade.routes.js';
import { friendsRoutes } from './modules/friends/friends.routes.js';
import { islandsRoutes } from './modules/islands/islands.routes.js';
import { adventureRoutes } from './modules/adventure/adventure.routes.js';
import { prisma } from './lib/prisma.js';

const PORT = Number(process.env.PORT ?? 3000);

async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(healthRoutes, { prefix: '/v1' });
  await app.register(authRoutes, { prefix: '/v1/auth' });
  await app.register(homeRoutes, { prefix: '/v1' });
  await app.register(questionsRoutes, { prefix: '/v1' });
  await app.register(practiceRoutes, { prefix: '/v1' });
  await app.register(missionsRoutes, { prefix: '/v1' });
  await app.register(skillsRoutes, { prefix: '/v1' });
  await app.register(questsRoutes, { prefix: '/v1' });
  await app.register(testsRoutes, { prefix: '/v1' });
  await app.register(bookmarksRoutes, { prefix: '/v1' });
  await app.register(worldsRoutes, { prefix: '/v1' });
  await app.register(characterRoutes, { prefix: '/v1' });
  await app.register(competeRoutes, { prefix: '/v1' });
  await app.register(myWorldRoutes, { prefix: '/v1' });
  await app.register(arenaRoutes, { prefix: '/v1' });
  await app.register(rewardsRoutes, { prefix: '/v1' });
  await app.register(arcadeRoutes, { prefix: '/v1' });
  await app.register(friendsRoutes, { prefix: '/v1' });
  await app.register(adminRoutes, { prefix: '/v1/admin' });
  await app.register(islandsRoutes);
  await app.register(adventureRoutes);

  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });

  return app;
}

async function main() {
  const app = await buildApp();
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`WonderRank API running at http://localhost:${PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
