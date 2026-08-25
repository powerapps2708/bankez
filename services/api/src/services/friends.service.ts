import type { PrismaClient } from '@prisma/client';

export type FriendListItem = {
  friendshipId: string;
  userId: string;
  displayName: string;
  level: number;
  status: 'accepted' | 'pending_incoming' | 'pending_outgoing';
  createdAt: string;
};

async function getLevel(prisma: PrismaClient, userId: string): Promise<number> {
  const row = await prisma.userLevel.findUnique({ where: { userId } });
  return row?.currentLevel ?? 1;
}

export async function areFriends(
  prisma: PrismaClient,
  userId: string,
  otherId: string,
): Promise<boolean> {
  if (userId === otherId) return true;
  const row = await prisma.friendship.findFirst({
    where: {
      status: 'accepted',
      OR: [
        { userId, friendId: otherId },
        { userId: otherId, friendId: userId },
      ],
    },
  });
  return !!row;
}

export async function canVisitWorld(
  prisma: PrismaClient,
  viewerId: string,
  ownerId: string,
): Promise<{ allowed: boolean; reason?: 'PRIVATE' | 'FRIENDS_ONLY' | 'NOT_FOUND' }> {
  if (viewerId === ownerId) return { allowed: true };

  const owner = await prisma.user.findUnique({ where: { id: ownerId } });
  if (!owner) return { allowed: false, reason: 'NOT_FOUND' };
  if (owner.worldVisibility === 'private') return { allowed: false, reason: 'PRIVATE' };
  if (owner.worldVisibility === 'friends') {
    const friends = await areFriends(prisma, viewerId, ownerId);
    if (!friends) return { allowed: false, reason: 'FRIENDS_ONLY' };
  }
  return { allowed: true };
}

export async function listFriends(prisma: PrismaClient, userId: string): Promise<FriendListItem[]> {
  const rows = await prisma.friendship.findMany({
    where: {
      OR: [{ userId }, { friendId: userId }],
    },
    include: {
      user: { select: { id: true, displayName: true } },
      friend: { select: { id: true, displayName: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const items: FriendListItem[] = [];
  for (const row of rows) {
    const isOutgoing = row.userId === userId;
    const peer = isOutgoing ? row.friend : row.user;
    const status =
      row.status === 'accepted'
        ? 'accepted'
        : isOutgoing
          ? 'pending_outgoing'
          : 'pending_incoming';

    items.push({
      friendshipId: row.id,
      userId: peer.id,
      displayName: peer.displayName,
      level: await getLevel(prisma, peer.id),
      status,
      createdAt: row.createdAt.toISOString(),
    });
  }
  return items;
}

export async function requestFriend(
  prisma: PrismaClient,
  userId: string,
  friendId: string,
): Promise<{ friendshipId: string; status: string }> {
  if (userId === friendId) {
    throw new Error('SELF_FRIEND');
  }

  const target = await prisma.user.findUnique({ where: { id: friendId } });
  if (!target) throw new Error('NOT_FOUND');

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userId, friendId },
        { userId: friendId, friendId: userId },
      ],
    },
  });

  if (existing) {
    if (existing.status === 'accepted') throw new Error('ALREADY_FRIENDS');
    if (existing.userId === userId) throw new Error('ALREADY_REQUESTED');
    // Reverse pending — auto-accept
    const updated = await prisma.friendship.update({
      where: { id: existing.id },
      data: { status: 'accepted' },
    });
    return { friendshipId: updated.id, status: 'accepted' };
  }

  const created = await prisma.friendship.create({
    data: { userId, friendId, status: 'pending' },
  });
  return { friendshipId: created.id, status: 'pending' };
}

export async function acceptFriend(
  prisma: PrismaClient,
  userId: string,
  friendshipId: string,
): Promise<{ friendshipId: string; status: string }> {
  const row = await prisma.friendship.findUnique({ where: { id: friendshipId } });
  if (!row || row.friendId !== userId) throw new Error('NOT_FOUND');
  if (row.status === 'accepted') return { friendshipId: row.id, status: 'accepted' };

  const updated = await prisma.friendship.update({
    where: { id: friendshipId },
    data: { status: 'accepted' },
  });
  return { friendshipId: updated.id, status: 'accepted' };
}

export async function removeFriend(
  prisma: PrismaClient,
  userId: string,
  friendshipId: string,
): Promise<void> {
  const row = await prisma.friendship.findUnique({ where: { id: friendshipId } });
  if (!row || (row.userId !== userId && row.friendId !== userId)) {
    throw new Error('NOT_FOUND');
  }
  await prisma.friendship.delete({ where: { id: friendshipId } });
}
