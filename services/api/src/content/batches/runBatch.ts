import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { computeContentHash } from '../../lib/question.service.js';
import type { DifficultyId, SubjectId } from '../curriculum.js';
import { isValidTopic } from '../curriculum.js';
import { findDuplicate, normalizeQuestionText } from '../dedupe.js';
import { generatePercentageEasy } from '../generators/maths/percentage.js';
import type { DraftQuestion } from '../validation/validateDraft.js';
import { validateDraft } from '../validation/validateDraft.js';

export interface BatchParams {
  subject: SubjectId;
  topic: string;
  difficulty: DifficultyId;
  count: number;
  seed?: number;
}

export interface BatchReport {
  batchId: string;
  generated: number;
  validated: number;
  rejected: number;
  duplicates: number;
  needsReview: number;
  reasons: string[];
  questionIds: string[];
}

function generateDrafts(params: BatchParams): DraftQuestion[] {
  if (params.subject === 'maths' && params.topic === 'percentages' && params.difficulty === 'easy') {
    return generatePercentageEasy(params.count, params.seed ?? 42);
  }
  throw new Error(
    `No generator registered for ${params.subject}/${params.topic}/${params.difficulty}`,
  );
}

export async function runGenerationBatch(params: BatchParams): Promise<BatchReport> {
  if (!isValidTopic(params.subject, params.topic)) {
    throw new Error(`Unknown topic ${params.topic} for subject ${params.subject}`);
  }

  const batch = await prisma.generationBatch.create({
    data: {
      subject: params.subject,
      topic: params.topic,
      difficulty: params.difficulty,
      requestedCount: params.count,
      status: 'running',
    },
  });

  const drafts = generateDrafts(params);
  const reasons: string[] = [];
  const questionIds: string[] = [];
  let validated = 0;
  let rejected = 0;
  let duplicates = 0;
  let needsReview = 0;

  const batchNormalized = new Set<string>();
  const batchHashes = new Set<string>();

  for (const draft of drafts) {
    const dup = await findDuplicate(prisma, draft, batchNormalized, batchHashes);
    if (dup) {
      duplicates++;
      reasons.push(`duplicate (${dup.kind}): ${draft.questionText.slice(0, 60)}`);
      continue;
    }

    const result = validateDraft(draft);
    if (!result.ok) {
      if (result.status === 'needs_review') needsReview++;
      else rejected++;
      reasons.push(`${result.status}: ${result.reasons.join('; ')} — ${draft.questionText.slice(0, 50)}`);
      continue;
    }

    const contentHash = computeContentHash(draft.questionText, draft.options);
    const normalizedText = normalizeQuestionText(draft.questionText);

    try {
      const row = await prisma.question.create({
        data: {
          questionText: draft.questionText,
          options: draft.options,
          correctAnswer: draft.correctAnswer,
          explanation: draft.explanation,
          solution: draft.solution,
          subject: draft.subject,
          topic: draft.topic,
          subtopic: draft.subtopic,
          difficulty: draft.difficulty,
          tags: draft.tags,
          estimatedTimeSeconds: draft.estimatedTimeSeconds,
          sourceType: draft.sourceType,
          sourceReference: draft.sourceReference,
          questionType: draft.questionType,
          status: 'validated',
          isActive: true,
          contentHash,
          normalizedText,
          batchId: batch.id,
        },
      });
      questionIds.push(row.id);
      validated++;
    } catch (err) {
      duplicates++;
      reasons.push(`db unique conflict: ${(err as Error).message}`);
    }
  }

  const report: BatchReport = {
    batchId: batch.id,
    generated: drafts.length,
    validated,
    rejected,
    duplicates,
    needsReview,
    reasons: reasons.slice(0, 40),
    questionIds,
  };

  await prisma.generationBatch.update({
    where: { id: batch.id },
    data: {
      generatedCount: drafts.length,
      validatedCount: validated,
      rejectedCount: rejected,
      duplicateCount: duplicates,
      needsReviewCount: needsReview,
      status: 'completed',
      report: report as unknown as Prisma.InputJsonValue,
      completedAt: new Date(),
    },
  });

  return report;
}
