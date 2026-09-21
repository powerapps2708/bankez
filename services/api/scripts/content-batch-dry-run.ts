#!/usr/bin/env tsx
/**
 * Offline validation of Percentage Easy pilot (no database).
 * Usage: npx tsx scripts/content-batch-dry-run.ts
 */
import { generatePercentageEasy } from '../src/content/generators/maths/percentage.js';
import { validateDraft } from '../src/content/validation/validateDraft.js';
import { normalizeQuestionText } from '../src/content/dedupe.js';
import { computeContentHash } from '../src/lib/question.service.js';

const count = Number(process.argv[2] ?? 20);
const drafts = generatePercentageEasy(count, 42);

let validated = 0;
let rejected = 0;
const reasons: string[] = [];
const hashes = new Set<string>();
const norms = new Set<string>();
let duplicates = 0;

for (const d of drafts) {
  const hash = computeContentHash(d.questionText, d.options);
  const norm = normalizeQuestionText(d.questionText);
  if (hashes.has(hash) || norms.has(norm)) {
    duplicates++;
    reasons.push(`dup: ${d.questionText.slice(0, 60)}`);
    continue;
  }
  hashes.add(hash);
  norms.add(norm);

  const v = validateDraft(d);
  if (v.ok) validated++;
  else {
    rejected++;
    reasons.push(`${v.status}: ${v.reasons.join('; ')} — ${d.questionText.slice(0, 50)}`);
  }
}

console.log(
  JSON.stringify(
    {
      generated: drafts.length,
      validated,
      rejected,
      duplicates,
      sample: drafts.slice(0, 3).map((d) => ({
        question: d.questionText,
        options: d.options,
        correctAnswer: d.correctAnswer,
        subtopic: d.subtopic,
        sourceReference: d.sourceReference,
      })),
      reasons: reasons.slice(0, 20),
    },
    null,
    2,
  ),
);

if (validated < count) process.exitCode = 1;
