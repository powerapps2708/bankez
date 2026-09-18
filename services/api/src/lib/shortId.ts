import { prisma } from '../lib/prisma.js';

const SHORT_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Short public player ID — easy to type when inviting friends (e.g. K7M2P). */
export function generateShortId(length = 5): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += SHORT_CHARS[Math.floor(Math.random() * SHORT_CHARS.length)];
  }
  return code;
}

export async function ensureUserShortId(userId: string): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { shortId: true },
  });
  if (existing?.shortId) return existing.shortId;

  for (let i = 0; i < 16; i++) {
    const shortId = generateShortId(5);
    try {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { shortId },
        select: { shortId: true },
      });
      if (updated.shortId) return updated.shortId;
    } catch {
      /* unique collision — retry */
    }
  }
  throw new Error('Could not assign short player ID');
}

export async function findUserByShortId(shortId: string) {
  return prisma.user.findUnique({
    where: { shortId: shortId.trim().toUpperCase() },
  });
}
