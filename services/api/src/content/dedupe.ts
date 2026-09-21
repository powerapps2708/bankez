import { computeContentHash } from '../lib/question.service.js';

export function normalizeQuestionText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[₹$]/g, 'rs')
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s.%#-]/g, '');
}

export function optionFingerprint(options: string[]): string {
  return options
    .map((o) => o.trim().toLowerCase().replace(/\s+/g, ' '))
    .sort()
    .join('|');
}

export type DedupeHit = { kind: 'exact_hash' | 'normalized_text' | 'option_set'; existingId?: string };

/**
 * Exact contentHash + normalized-text near-dup against DB rows and in-batch set.
 */
export async function findDuplicate(
  prisma: {
    question: {
      findFirst: (args: {
        where: Record<string, unknown>;
        select: { id: true };
      }) => Promise<{ id: string } | null>;
    };
  },
  draft: { questionText: string; options: string[] },
  batchNormalized = new Set<string>(),
  batchHashes = new Set<string>(),
): Promise<DedupeHit | null> {
  const hash = computeContentHash(draft.questionText, draft.options);
  if (batchHashes.has(hash)) return { kind: 'exact_hash' };
  batchHashes.add(hash);

  const existingHash = await prisma.question.findFirst({
    where: { contentHash: hash },
    select: { id: true },
  });
  if (existingHash) return { kind: 'exact_hash', existingId: existingHash.id };

  const normalized = normalizeQuestionText(draft.questionText);
  if (normalized.length >= 24) {
    if (batchNormalized.has(normalized)) return { kind: 'normalized_text' };
    batchNormalized.add(normalized);

    const near = await prisma.question.findFirst({
      where: { normalizedText: normalized },
      select: { id: true },
    });
    if (near) return { kind: 'normalized_text', existingId: near.id };
  }

  return null;
}
