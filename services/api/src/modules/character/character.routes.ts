import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { getPlayerSummary, spendCoins } from '../../services/economy.service.js';
import {
  getIdempotencyKey,
  getIdempotencyResponse,
  storeIdempotencyResponse,
} from '../../lib/idempotency.js';

function toCharacterLayers(character: {
  faceConfig: unknown;
  hairId: string | null;
  outfitId: string | null;
  armorId: string | null;
  accessoryIds: unknown;
  effectId: string | null;
  frameId: string | null;
}) {
  return {
    faceId: (character.faceConfig as { faceId?: string }).faceId ?? 'face-01',
    hairId: character.hairId ?? undefined,
    outfitId: character.outfitId ?? undefined,
    armorId: character.armorId ?? undefined,
    accessoryIds: (character.accessoryIds as string[] | null) ?? undefined,
    effectId: character.effectId ?? undefined,
    frameId: character.frameId ?? undefined,
  };
}

function cosmeticDto(c: {
  id: string;
  category: string;
  name: string;
  rarity: string;
  unlockType: string;
  coinPrice: number | null;
  assetKey: string;
}, owned: boolean, equipped: boolean) {
  return {
    id: c.id,
    category: c.category,
    name: c.name,
    rarity: c.rarity,
    unlockType: c.unlockType,
    coinPrice: c.coinPrice ?? undefined,
    assetKey: c.assetKey,
    owned,
    equipped,
    purchasable: Boolean(c.coinPrice && c.coinPrice > 0 && !owned),
  };
}

function isEquipped(
  character: {
    faceConfig: unknown;
    hairId: string | null;
    outfitId: string | null;
    armorId: string | null;
    accessoryIds: unknown;
    effectId: string | null;
    frameId: string | null;
  },
  cosmetic: { category: string; assetKey: string },
): boolean {
  const layers = toCharacterLayers(character);
  switch (cosmetic.category) {
    case 'face':
      return layers.faceId === cosmetic.assetKey;
    case 'hair':
      return layers.hairId === cosmetic.assetKey;
    case 'outfit':
      return layers.outfitId === cosmetic.assetKey;
    case 'armor':
      return layers.armorId === cosmetic.assetKey;
    case 'effect':
      return layers.effectId === cosmetic.assetKey;
    case 'frame':
      return layers.frameId === cosmetic.assetKey;
    case 'accessory':
      return (layers.accessoryIds ?? []).includes(cosmetic.assetKey);
    default:
      return false;
  }
}

export const characterRoutes: FastifyPluginAsync = async (app) => {
  app.get('/character/me', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const character = await prisma.character.findUnique({ where: { userId: auth.sub } });
    if (!character) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_CHARACTER', message: 'Complete onboarding first' },
      });
    }

    return reply.send({
      success: true,
      data: { equippedLayers: toCharacterLayers(character) },
    });
  });

  app.get('/locker', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const [player, character, inventory, catalog] = await Promise.all([
      getPlayerSummary(prisma, auth.sub),
      prisma.character.findUnique({ where: { userId: auth.sub } }),
      prisma.userInventory.findMany({
        where: { userId: auth.sub },
        include: { cosmetic: true },
      }),
      prisma.cosmetic.findMany({ where: { isActive: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] }),
    ]);

    if (!character) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_CHARACTER', message: 'Complete onboarding first' },
      });
    }

    const ownedIds = new Set(inventory.map((i) => i.cosmeticId));
    const items = catalog.map((c) =>
      cosmeticDto(c, ownedIds.has(c.id) || c.unlockType === 'starter', isEquipped(character, c)),
    );

    const byCategory = items.reduce<Record<string, typeof items>>((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});

    return reply.send({
      success: true,
      data: {
        coins: player.coins,
        equippedLayers: toCharacterLayers(character),
        categories: byCategory,
        items,
      },
    });
  });

  app.post('/locker/equip/:cosmeticId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const { cosmeticId } = z.object({ cosmeticId: z.string().uuid() }).parse(request.params);

    const cosmetic = await prisma.cosmetic.findUnique({ where: { id: cosmeticId } });
    if (!cosmetic) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Cosmetic not found' },
      });
    }

    const owned = await prisma.userInventory.findUnique({
      where: { userId_cosmeticId: { userId: auth.sub, cosmeticId } },
    });

    if (!owned && cosmetic.unlockType !== 'starter') {
      return reply.status(403).send({
        success: false,
        error: { code: 'NOT_OWNED', message: 'Purchase this item first' },
      });
    }

    const character = await prisma.character.findUnique({ where: { userId: auth.sub } });
    if (!character) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NO_CHARACTER', message: 'No character' },
      });
    }

    const update: Record<string, unknown> = {};
    switch (cosmetic.category) {
      case 'face':
        update.faceConfig = { faceId: cosmetic.assetKey };
        break;
      case 'hair':
        update.hairId = cosmetic.assetKey;
        break;
      case 'outfit':
        update.outfitId = cosmetic.assetKey;
        break;
      case 'armor':
        update.armorId = cosmetic.assetKey;
        break;
      case 'effect':
        update.effectId = cosmetic.assetKey;
        break;
      case 'frame':
        update.frameId = cosmetic.assetKey;
        break;
      case 'accessory': {
        const current = (character.accessoryIds as string[] | null) ?? [];
        update.accessoryIds = current.includes(cosmetic.assetKey)
          ? current.filter((k) => k !== cosmetic.assetKey)
          : [...current.slice(0, 2), cosmetic.assetKey];
        break;
      }
      default:
        return reply.status(400).send({
          success: false,
          error: { code: 'INVALID_CATEGORY', message: 'Cannot equip this category' },
        });
    }

    const updated = await prisma.character.update({
      where: { userId: auth.sub },
      data: update,
    });

    return reply.send({
      success: true,
      data: { equippedLayers: toCharacterLayers(updated) },
    });
  });

  app.post('/locker/purchase/:cosmeticId', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const idempotencyKey = getIdempotencyKey(request);
    if (idempotencyKey) {
      const cached = await getIdempotencyResponse(auth.sub, idempotencyKey);
      if (cached) return reply.send(cached);
    }

    const { cosmeticId } = z.object({ cosmeticId: z.string().uuid() }).parse(request.params);

    const cosmetic = await prisma.cosmetic.findUnique({ where: { id: cosmeticId } });
    if (!cosmetic || !cosmetic.isActive) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Cosmetic not found' },
      });
    }

    if (!cosmetic.coinPrice || cosmetic.coinPrice <= 0) {
      return reply.status(400).send({
        success: false,
        error: { code: 'NOT_PURCHASABLE', message: 'This item cannot be purchased with coins' },
      });
    }

    const existing = await prisma.userInventory.findUnique({
      where: { userId_cosmeticId: { userId: auth.sub, cosmeticId } },
    });

    if (existing) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ALREADY_OWNED', message: 'You already own this item' },
      });
    }

    const spend = await spendCoins(prisma, {
      userId: auth.sub,
      amount: cosmetic.coinPrice,
      source: 'cosmetic_purchase',
      referenceId: cosmeticId,
      idempotencyKey: idempotencyKey ?? undefined,
    });

    if (!spend.success) {
      return reply.status(402).send({
        success: false,
        error: { code: 'INSUFFICIENT_COINS', message: spend.error ?? 'Not enough coins' },
      });
    }

    await prisma.userInventory.create({
      data: { userId: auth.sub, cosmeticId },
    });

    const responseBody = {
      success: true,
      data: {
        cosmeticId,
        coinsRemaining: spend.balance,
        item: {
          id: cosmetic.id,
          name: cosmetic.name,
          category: cosmetic.category,
          assetKey: cosmetic.assetKey,
          rarity: cosmetic.rarity,
        },
      },
    };

    if (idempotencyKey) await storeIdempotencyResponse(auth.sub, idempotencyKey, responseBody);
    return reply.send(responseBody);
  });
};
