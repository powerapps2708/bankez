import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { getPlayerSummary, spendCoins } from '../../services/economy.service.js';
import { canVisitWorld } from '../../services/friends.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';
import { CATEGORY_LABELS, placementTagsForItem } from '../../lib/placement-tags.js';

const LAND_TIERS = [
  { minLevel: 1, tier: 1, label: 'Starter Plot', width: 8, height: 8 },
  { minLevel: 5, tier: 2, label: 'Starter House', width: 10, height: 10 },
  { minLevel: 10, tier: 3, label: 'Expanded Garden', width: 12, height: 12 },
  { minLevel: 15, tier: 4, label: 'Personal Street', width: 14, height: 14 },
  { minLevel: 20, tier: 5, label: 'Small Neighborhood', width: 16, height: 16 },
  { minLevel: 30, tier: 6, label: 'Personal District', width: 18, height: 18 },
  { minLevel: 40, tier: 7, label: 'Advanced City', width: 20, height: 20 },
];

const ARENA_GRID = { width: 8, height: 6, label: 'Personal Arena' };

function landForLevel(playerLevel: number) {
  let best = LAND_TIERS[0];
  for (const tier of LAND_TIERS) {
    if (playerLevel >= tier.minLevel) best = tier;
  }
  return best;
}

async function ensureWorldExpansion(userId: string, playerLevel: number) {
  const land = landForLevel(playerLevel);
  return prisma.worldExpansion.upsert({
    where: { userId },
    create: {
      userId,
      landTier: land.tier,
      gridWidth: land.width,
      gridHeight: land.height,
      arenaGridWidth: ARENA_GRID.width,
      arenaGridHeight: ARENA_GRID.height,
    },
    update: {
      landTier: land.tier,
      gridWidth: land.width,
      gridHeight: land.height,
      arenaGridWidth: ARENA_GRID.width,
      arenaGridHeight: ARENA_GRID.height,
    },
  });
}

function overlaps(
  x: number,
  y: number,
  w: number,
  h: number,
  placements: Array<{ gridX: number; gridY: number; building: { width: number; height: number }; id?: string }>,
  excludeId?: string,
) {
  for (const p of placements) {
    if (excludeId && p.id === excludeId) continue;
    const pw = p.building.width;
    const ph = p.building.height;
    const noOverlap =
      x + w <= p.gridX || p.gridX + pw <= x || y + h <= p.gridY || p.gridY + ph <= y;
    if (!noOverlap) return true;
  }
  return false;
}

function mapCatalogItem(
  b: {
    id: string;
    slug: string;
    name: string;
    category: string;
    zone: string;
    coinPrice: number;
    unlockLevel: number;
    assetKey: string;
    modelGlb?: string | null;
    description?: string | null;
    rarity?: string;
    emoji: string;
    width: number;
    height: number;
    hasInterior: boolean;
    interiorWidth: number | null;
    interiorHeight: number | null;
  },
  playerLevel: number,
) {
  const isProtected = b.slug === 'starter-tent';
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    category: b.category,
    categoryLabel: CATEGORY_LABELS[b.category] ?? b.category,
    zone: b.zone as 'land' | 'arena' | 'interior',
    coinPrice: b.coinPrice,
    unlockType: 'coin' as const,
    unlockLevel: b.unlockLevel,
    assetKey: b.assetKey,
    modelGlb: b.modelGlb ?? undefined,
    description: b.description ?? undefined,
    rarity: b.rarity ?? 'common',
    emoji: b.emoji,
    width: b.width,
    height: b.height,
    hasInterior: b.hasInterior,
    interiorWidth: b.interiorWidth,
    interiorHeight: b.interiorHeight,
    placementTags: placementTagsForItem(b),
    isProtected,
    unlocked: playerLevel >= b.unlockLevel,
    purchasable: playerLevel >= b.unlockLevel && b.coinPrice > 0 && !isProtected,
  };
}

async function migrateArenaToLand(userId: string) {
  await prisma.worldLayout.updateMany({
    where: { userId, zone: 'arena' },
    data: { zone: 'land' },
  });
}

function mapPlacement(p: {
  id: string;
  buildingId: string;
  zone: string;
  gridX: number;
  gridY: number;
  rotation: number;
  building: {
    slug: string;
    name: string;
    emoji: string;
    assetKey: string;
    modelGlb: string | null;
    width: number;
    height: number;
    category: string;
    hasInterior: boolean;
    interiorWidth: number | null;
    interiorHeight: number | null;
  };
}) {
  return {
    id: p.id,
    buildingId: p.buildingId,
    zone: p.zone as 'land' | 'arena',
    gridX: p.gridX,
    gridY: p.gridY,
    rotation: p.rotation,
    building: {
      slug: p.building.slug,
      name: p.building.name,
      emoji: p.building.emoji,
      assetKey: p.building.assetKey,
      modelGlb: p.building.modelGlb ?? undefined,
      width: p.building.width,
      height: p.building.height,
      category: p.building.category,
      hasInterior: p.building.hasInterior,
      interiorWidth: p.building.interiorWidth,
      interiorHeight: p.building.interiorHeight,
    },
  };
}

async function buildWorldPayload(userId: string, viewerId: string) {
  const [user, player, expansion, placements, character] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    getPlayerSummary(prisma, userId),
    prisma.worldExpansion.findUnique({ where: { userId } }),
    prisma.worldLayout.findMany({
      where: { userId },
      include: { building: true },
      orderBy: { placedAt: 'asc' },
    }),
    prisma.character.findUnique({ where: { userId } }),
  ]);

  if (!user) return null;

  const land = landForLevel(player.level);
  const exp =
    expansion ??
    (await ensureWorldExpansion(userId, player.level));

  const catalog = await prisma.buildingCatalog.findMany({
    where: { isActive: true, zone: { in: ['land', 'arena'] } },
    orderBy: [{ category: 'asc' }, { coinPrice: 'asc' }],
  });

  const catalogItems = catalog.map((b) => mapCatalogItem(b, player.level));
  const mapped = placements.map(mapPlacement);
  const landPlacements = mapped.filter((p) => p.zone === 'land');
  const arenaPlacements = mapped.filter((p) => p.zone === 'arena');

  return {
    isOwner: userId === viewerId,
    owner: {
      id: user.id,
      displayName: user.displayName,
      level: player.level,
      streak: player.streak,
    },
    land: {
      tier: exp.landTier,
      label: land.label,
      gridWidth: exp.gridWidth,
      gridHeight: exp.gridHeight,
    },
    arena: {
      label: land.label,
      gridWidth: exp.gridWidth,
      gridHeight: exp.gridHeight,
    },
    coins: userId === viewerId ? player.coins : undefined,
    character: character
      ? {
          faceId: (character.faceConfig as { faceId?: string }).faceId,
          hairId: character.hairId ?? undefined,
          outfitId: character.outfitId ?? undefined,
          armorId: character.armorId ?? undefined,
          accessoryIds: (character.accessoryIds as string[] | null) ?? undefined,
          effectId: character.effectId ?? undefined,
          frameId: character.frameId ?? undefined,
        }
      : null,
    landPlacements,
    arenaPlacements,
    placements: mapped,
    catalog: userId === viewerId ? catalogItems : undefined,
    stats: {
      landCount: landPlacements.length,
      arenaCount: arenaPlacements.length,
      buildingCount: landPlacements.length + arenaPlacements.length,
    },
  };
}

async function ensureStarterPlacement(userId: string, gridWidth: number, gridHeight: number) {
  const count = await prisma.worldLayout.count({ where: { userId, zone: { in: ['land', 'arena'] } } });
  if (count > 0) return;

  const tent = await prisma.buildingCatalog.findFirst({
    where: { slug: 'starter-tent', isActive: true },
  });
  if (!tent) return;

  const x = Math.max(0, Math.floor(gridWidth / 2) - 1);
  const y = Math.max(0, Math.floor(gridHeight / 2) - 1);

  await prisma.worldLayout.create({
    data: { userId, buildingId: tent.id, zone: 'land', gridX: x, gridY: y },
  });
}

export const myWorldRoutes: FastifyPluginAsync = async (app) => {
  app.get('/my-world', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const player = await getPlayerSummary(prisma, auth.sub);
    const expansion = await ensureWorldExpansion(auth.sub, player.level);
    await ensureStarterPlacement(auth.sub, expansion.gridWidth, expansion.gridHeight);

    const data = await buildWorldPayload(auth.sub, auth.sub);
    return reply.send({ success: true, data });
  });

  app.get('/my-world/catalog', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const query = z.object({ zone: z.enum(['land', 'arena', 'interior']).optional() }).parse(request.query);
    const player = await getPlayerSummary(prisma, auth.sub);
    const catalog = await prisma.buildingCatalog.findMany({
      where: {
        isActive: true,
        ...(query.zone ? { zone: query.zone === 'arena' ? 'land' : query.zone } : { zone: 'land' }),
      },
      orderBy: [{ category: 'asc' }, { coinPrice: 'asc' }],
    });

    return reply.send({
      success: true,
      data: catalog.map((b) => mapCatalogItem(b, player.level)),
    });
  });

  app.post('/my-world/place', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const body = z
      .object({
        buildingId: z.string().uuid(),
        zone: z.enum(['land', 'arena']).default('land'),
        gridX: z.number().int().min(0),
        gridY: z.number().int().min(0),
        rotation: z.number().int().min(0).max(3).default(0),
      })
      .parse(request.body);

    const [player, expansion, building, placements] = await Promise.all([
      getPlayerSummary(prisma, auth.sub),
      prisma.worldExpansion.findUnique({ where: { userId: auth.sub } }),
      prisma.buildingCatalog.findUnique({ where: { id: body.buildingId } }),
      prisma.worldLayout.findMany({
        where: { userId: auth.sub, zone: { in: ['land', 'arena'] } },
        include: { building: true },
      }),
    ]);

    if (!building || !building.isActive) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Building not found' },
      });
    }

    if (building.zone !== 'land') {
      return reply.status(400).send({
        success: false,
        error: { code: 'WRONG_ZONE', message: 'This item cannot be placed outdoors' },
      });
    }

    if (player.level < building.unlockLevel) {
      return reply.status(403).send({
        success: false,
        error: { code: 'LEVEL_LOCKED', message: `Unlocks at player level ${building.unlockLevel}` },
      });
    }

    if (building.slug === 'starter-tent') {
      const hasTent = placements.some((p) => p.building.slug === 'starter-tent');
      if (hasTent) {
        return reply.status(409).send({
          success: false,
          error: {
            code: 'STARTER_EXISTS',
            message: 'Your starter tent is already placed — it stays protected in your world.',
          },
        });
      }
    }

    const exp = expansion ?? (await ensureWorldExpansion(auth.sub, player.level));
    const gridW = exp.gridWidth;
    const gridH = exp.gridHeight;

    if (body.gridX + building.width > gridW || body.gridY + building.height > gridH) {
      return reply.status(400).send({
        success: false,
        error: { code: 'OUT_OF_BOUNDS', message: 'Placement is outside this zone' },
      });
    }

    if (overlaps(body.gridX, body.gridY, building.width, building.height, placements)) {
      return reply.status(409).send({
        success: false,
        error: { code: 'OVERLAP', message: 'Something is already placed here' },
      });
    }

    if (building.coinPrice > 0) {
      const spend = await spendCoins(prisma, {
        userId: auth.sub,
        amount: building.coinPrice,
        source: 'building_place',
        referenceId: building.id,
        idempotencyKey: idempotencyKey ?? undefined,
      });

      if (!spend.success) {
        return reply.status(402).send({
          success: false,
          error: {
            code: 'INSUFFICIENT_COINS',
            message: spend.error ?? 'Not enough coins',
            details: {
              required: building.coinPrice,
              available: player.coins,
              shortfall: Math.max(0, building.coinPrice - player.coins),
            },
          },
        });
      }
    }

    const placement = await prisma.worldLayout.create({
      data: {
        userId: auth.sub,
        buildingId: building.id,
        zone: 'land',
        gridX: body.gridX,
        gridY: body.gridY,
        rotation: body.rotation,
      },
      include: { building: true },
    });

    const updatedPlayer = await getPlayerSummary(prisma, auth.sub);

    const responseBody = {
      success: true,
      data: {
        placement: mapPlacement(placement),
        coinsRemaining: updatedPlayer.coins,
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });

  app.delete('/my-world/placements/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const placement = await prisma.worldLayout.findFirst({
      where: { id, userId: auth.sub },
    });

    if (!placement) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Placement not found' },
      });
    }

    if (placement.buildingId) {
      const tent = await prisma.buildingCatalog.findFirst({ where: { slug: 'starter-tent' } });
      if (tent && placement.buildingId === tent.id) {
        return reply.status(403).send({
          success: false,
          error: { code: 'PROTECTED', message: 'Your starter tent stays — decorate around it!' },
        });
      }
    }

    await prisma.worldLayout.delete({ where: { id } });

    return reply.send({ success: true, data: { removed: id } });
  });

  app.patch('/my-world/placements/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const body = z
      .object({
        gridX: z.number().int().min(0),
        gridY: z.number().int().min(0),
        rotation: z.number().int().min(0).max(3).optional(),
      })
      .parse(request.body);

    const [placement, expansion, placements] = await Promise.all([
      prisma.worldLayout.findFirst({
        where: { id, userId: auth.sub },
        include: { building: true },
      }),
      prisma.worldExpansion.findUnique({ where: { userId: auth.sub } }),
      prisma.worldLayout.findMany({
        where: { userId: auth.sub, zone: { in: ['land', 'arena'] } },
        include: { building: true },
      }),
    ]);

    if (!placement || !placement.building) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Placement not found' },
      });
    }

    if (placement.building.slug === 'starter-tent') {
      return reply.status(403).send({
        success: false,
        error: { code: 'PROTECTED', message: 'Your starter tent stays — decorate around it!' },
      });
    }

    const player = await getPlayerSummary(prisma, auth.sub);
    const exp = expansion ?? (await ensureWorldExpansion(auth.sub, player.level));
    const gridW = exp.gridWidth;
    const gridH = exp.gridHeight;
    const building = placement.building;

    if (body.gridX + building.width > gridW || body.gridY + building.height > gridH) {
      return reply.status(400).send({
        success: false,
        error: { code: 'OUT_OF_BOUNDS', message: 'Placement is outside this zone' },
      });
    }

    if (overlaps(body.gridX, body.gridY, building.width, building.height, placements, id)) {
      return reply.status(409).send({
        success: false,
        error: { code: 'OVERLAP', message: 'Something is already placed here' },
      });
    }

    const updated = await prisma.worldLayout.update({
      where: { id },
      data: {
        gridX: body.gridX,
        gridY: body.gridY,
        ...(body.rotation !== undefined ? { rotation: body.rotation } : {}),
      },
      include: { building: true },
    });

    return reply.send({
      success: true,
      data: { placement: mapPlacement(updated) },
    });
  });

  app.get('/my-world/placements/:layoutId/interior', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { layoutId } = z.object({ layoutId: z.string().uuid() }).parse(request.params);

    const layout = await prisma.worldLayout.findFirst({
      where: { id: layoutId },
      include: { building: true, interiorLayouts: { include: { item: true } } },
    });

    if (!layout) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Building not found' },
      });
    }

    if (!layout.building.hasInterior || !layout.building.interiorWidth || !layout.building.interiorHeight) {
      return reply.status(400).send({
        success: false,
        error: { code: 'NO_INTERIOR', message: 'This building has no interior' },
      });
    }

    const isOwner = layout.userId === auth.sub;
    if (!isOwner) {
      const access = await canVisitWorld(prisma, auth.sub, layout.userId);
      if (!access.allowed) {
        const code = access.reason === 'FRIENDS_ONLY' ? 'FRIENDS_ONLY' : 'PRIVATE';
        const message =
          access.reason === 'FRIENDS_ONLY'
            ? 'Only friends can visit this world'
            : 'This world is private';
        return reply.status(403).send({
          success: false,
          error: { code, message },
        });
      }
    }

    const player = await getPlayerSummary(prisma, auth.sub);
    const interiorCatalog = await prisma.buildingCatalog.findMany({
      where: { isActive: true, zone: 'interior' },
      orderBy: [{ category: 'asc' }, { coinPrice: 'asc' }],
    });

    return reply.send({
      success: true,
      data: {
        layoutId: layout.id,
        buildingName: layout.building.name,
        buildingEmoji: layout.building.emoji,
        gridWidth: layout.building.interiorWidth,
        gridHeight: layout.building.interiorHeight,
        coins: isOwner ? player.coins : undefined,
        placements: layout.interiorLayouts.map((p) => ({
          id: p.id,
          itemId: p.itemId,
          gridX: p.gridX,
          gridY: p.gridY,
          rotation: p.rotation,
          item: {
            slug: p.item.slug,
            name: p.item.name,
            emoji: p.item.emoji,
            assetKey: p.item.assetKey,
            modelGlb: p.item.modelGlb ?? undefined,
            width: p.item.width,
            height: p.item.height,
            category: p.item.category,
          },
        })),
        catalog: isOwner ? interiorCatalog.map((b) => mapCatalogItem(b, player.level)) : [],
      },
    });
  });

  app.post('/my-world/placements/:layoutId/interior/place', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const { layoutId } = z.object({ layoutId: z.string().uuid() }).parse(request.params);
    const body = z
      .object({
        itemId: z.string().uuid(),
        gridX: z.number().int().min(0),
        gridY: z.number().int().min(0),
        rotation: z.number().int().min(0).max(3).default(0),
      })
      .parse(request.body);

    const layout = await prisma.worldLayout.findFirst({
      where: { id: layoutId, userId: auth.sub },
      include: {
        building: true,
        interiorLayouts: { include: { item: true } },
      },
    });

    if (!layout || !layout.building.hasInterior || !layout.building.interiorWidth || !layout.building.interiorHeight) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Interior not available' },
      });
    }

    const item = await prisma.buildingCatalog.findUnique({ where: { id: body.itemId } });
    if (!item || !item.isActive || item.zone !== 'interior') {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Interior item not found' },
      });
    }

    const player = await getPlayerSummary(prisma, auth.sub);
    if (player.level < item.unlockLevel) {
      return reply.status(403).send({
        success: false,
        error: { code: 'LEVEL_LOCKED', message: `Unlocks at player level ${item.unlockLevel}` },
      });
    }

    const interiorPlacements = layout.interiorLayouts.map((p) => ({
      id: p.id,
      gridX: p.gridX,
      gridY: p.gridY,
      building: { width: p.item.width, height: p.item.height },
    }));

    if (
      body.gridX + item.width > layout.building.interiorWidth ||
      body.gridY + item.height > layout.building.interiorHeight
    ) {
      return reply.status(400).send({
        success: false,
        error: { code: 'OUT_OF_BOUNDS', message: 'Outside room bounds' },
      });
    }

    if (overlaps(body.gridX, body.gridY, item.width, item.height, interiorPlacements)) {
      return reply.status(409).send({
        success: false,
        error: { code: 'OVERLAP', message: 'Something is already here' },
      });
    }

    if (item.coinPrice > 0) {
      const spend = await spendCoins(prisma, {
        userId: auth.sub,
        amount: item.coinPrice,
        source: 'interior_place',
        referenceId: item.id,
        idempotencyKey: idempotencyKey ?? undefined,
      });
      if (!spend.success) {
        return reply.status(402).send({
          success: false,
          error: { code: 'INSUFFICIENT_COINS', message: spend.error ?? 'Not enough coins' },
        });
      }
    }

    const placed = await prisma.interiorLayout.create({
      data: {
        layoutId,
        itemId: item.id,
        gridX: body.gridX,
        gridY: body.gridY,
        rotation: body.rotation,
      },
      include: { item: true },
    });

    const updatedPlayer = await getPlayerSummary(prisma, auth.sub);
    const responseBody = {
      success: true,
      data: {
        placement: {
          id: placed.id,
          itemId: placed.itemId,
          gridX: placed.gridX,
          gridY: placed.gridY,
          rotation: placed.rotation,
          item: {
            slug: placed.item.slug,
            name: placed.item.name,
            emoji: placed.item.emoji,
            assetKey: placed.item.assetKey,
            width: placed.item.width,
            height: placed.item.height,
            category: placed.item.category,
          },
        },
        coinsRemaining: updatedPlayer.coins,
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });

  app.delete('/my-world/interior/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const placement = await prisma.interiorLayout.findFirst({
      where: { id },
      include: { layout: true },
    });

    if (!placement || placement.layout.userId !== auth.sub) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Item not found' },
      });
    }

    await prisma.interiorLayout.delete({ where: { id } });

    return reply.send({ success: true, data: { removed: id } });
  });

  app.get('/my-world/visit/:userId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { userId } = z.object({ userId: z.string().uuid() }).parse(request.params);

    if (userId === auth.sub) {
      const player = await getPlayerSummary(prisma, auth.sub);
      const expansion = await ensureWorldExpansion(auth.sub, player.level);
      await migrateArenaToLand(auth.sub);
      await ensureStarterPlacement(auth.sub, expansion.gridWidth, expansion.gridHeight);
      const data = await buildWorldPayload(userId, auth.sub);
      return reply.send({ success: true, data });
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Player not found' },
      });
    }

    const access = await canVisitWorld(prisma, auth.sub, userId);
    if (!access.allowed) {
      const code = access.reason === 'FRIENDS_ONLY' ? 'FRIENDS_ONLY' : 'PRIVATE';
      const message =
        access.reason === 'FRIENDS_ONLY'
          ? 'Only friends can visit this world'
          : 'This world is private';
      return reply.status(403).send({
        success: false,
        error: { code, message },
      });
    }

    const data = await buildWorldPayload(userId, auth.sub);
    return reply.send({ success: true, data });
  });
};
