#!/usr/bin/env tsx
/**
 * Import the offline pilot batch into the DB (requires Postgres).
 *   npx tsx scripts/import-pilot-batch.ts
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../src/lib/prisma.js';
import { computeContentHash } from '../src/lib/question.service.js';
import { normalizeQuestionText } from '../src/content/dedupe.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const path = resolve(__dirname, '../prisma/pilot-percentage-easy-20.json');
  const { questions } = JSON.parse(readFileSync(path, 'utf8')) as {
    questions: Array<{
      questionText: string;
      options: string[];
      correctAnswer: number;
      subject: string;
      topic: string;
      subtopic?: string;
      difficulty: string;
      explanation: string;
      solution: string;
      status: string;
      tags?: string[];
    }>;
  };

  const batch = await prisma.generationBatch.create({
    data: {
      subject: 'maths',
      topic: 'percentages',
      difficulty: 'easy',
      requestedCount: questions.length,
      status: 'running',
    },
  });

  let validated = 0;
  let duplicates = 0;
  const ids: string[] = [];

  for (const q of questions) {
    const contentHash = computeContentHash(q.questionText, q.options);
    try {
      const row = await prisma.question.create({
        data: {
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          solution: q.solution,
          subject: q.subject,
          topic: q.topic,
          subtopic: q.subtopic,
          difficulty: q.difficulty,
          tags: q.tags ?? [],
          status: 'validated',
          sourceType: 'original_generated',
          sourceReference:
            'Concept: Percentages — SSC CGL Quant syllabus; WonderRank internal concept inventory (original wording)',
          questionType: 'mcq',
          estimatedTimeSeconds: 50,
          contentHash,
          normalizedText: normalizeQuestionText(q.questionText),
          isActive: true,
          batchId: batch.id,
        },
      });
      ids.push(row.id);
      validated++;
    } catch {
      duplicates++;
    }
  }

  const report = {
    batchId: batch.id,
    generated: questions.length,
    validated,
    rejected: 0,
    duplicates,
    needsReview: 0,
    questionIds: ids,
  };

  await prisma.generationBatch.update({
    where: { id: batch.id },
    data: {
      generatedCount: questions.length,
      validatedCount: validated,
      duplicateCount: duplicates,
      status: 'completed',
      report,
      completedAt: new Date(),
    },
  });

  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
