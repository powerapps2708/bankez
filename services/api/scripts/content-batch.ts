#!/usr/bin/env tsx
/**
 * CLI: npm run content:batch -- --subject maths --topic percentages --difficulty easy --count 20
 */
import 'dotenv/config';
import { runGenerationBatch } from '../src/content/batches/runBatch.js';
import type { DifficultyId, SubjectId } from '../src/content/curriculum.js';
import { prisma } from '../src/lib/prisma.js';

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

async function main() {
  const subject = (arg('subject', 'maths') ?? 'maths') as SubjectId;
  const topic = arg('topic', 'percentages') ?? 'percentages';
  const difficulty = (arg('difficulty', 'easy') ?? 'easy') as DifficultyId;
  const count = Number(arg('count', '20') ?? 20);
  const seed = Number(arg('seed', '42') ?? 42);

  console.log(`Running batch: ${subject} / ${topic} / ${difficulty} × ${count}`);
  const report = await runGenerationBatch({ subject, topic, difficulty, count, seed });
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
