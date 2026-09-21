/**
 * Original Percentage (easy) question generator.
 * Concepts from SSC CGL Quant syllabus + internal WonderRank percentage concept inventory.
 * Questions are independently authored — not copied from any paper.
 */
import type { DraftQuestion } from '../../validation/validateDraft.js';

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function int(rng: () => number, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function shuffleInPlace<T>(rng: () => number, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function assemble(
  correct: number,
  distractors: number[],
  format: (n: number) => string = String,
): { options: string[]; correctAnswer: number; expectedNumeric: number } {
  const uniq = [correct, ...distractors].filter((v, i, a) => a.indexOf(v) === i);
  while (uniq.length < 4) {
    const d = correct + (uniq.length + 1) * (correct % 7 === 0 ? 3 : 5);
    if (!uniq.includes(d)) uniq.push(d);
  }
  const values = uniq.slice(0, 4);
  const options = values.map(format);
  const correctAnswer = values.indexOf(correct);
  return { options, correctAnswer, expectedNumeric: correct };
}

type Builder = (rng: () => number) => DraftQuestion;

const SOURCE_REF =
  'Concept: Percentages — SSC CGL Quant syllabus; WonderRank internal concept inventory (original wording)';

const builders: Builder[] = [
  // 1 Basic % of a number
  (rng) => {
    const pct = pick(rng, [10, 12, 15, 20, 25, 30, 40, 50]);
    const base = int(rng, 80, 400) * 2;
    const ans = (base * pct) / 100;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      (base * (pct + 5)) / 100,
      base - pct,
      (base * pct) / 10,
    ]);
    return draft({
      subtopic: 'Basic percentage',
      text: `What is ${pct}% of ${base}?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `${pct}% of ${base} = (${pct}/100) × ${base} = ${ans}.`,
      solution: `Step 1: Convert ${pct}% to a fraction: ${pct}/100.\nStep 2: Multiply by the base: (${pct}/100) × ${base} = ${ans}.\nStep 3: Match option ${ans}.`,
      tags: ['percentage', 'basic'],
      time: 45,
    });
  },
  // 2 Percentage increase
  (rng) => {
    const oldV = int(rng, 40, 120) * 10;
    const pct = pick(rng, [8, 10, 12, 15, 20, 25]);
    const ans = oldV * (1 + pct / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      oldV + pct,
      oldV * (pct / 100),
      oldV * (1 - pct / 100),
    ]);
    return draft({
      subtopic: 'Percentage increase',
      text: `A town's population was ${oldV}. It increased by ${pct}%. What is the new population?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `New = ${oldV} × (1 + ${pct}/100) = ${ans}.`,
      solution: `Increase amount = ${pct}% of ${oldV} = ${(oldV * pct) / 100}.\nNew population = ${oldV} + ${(oldV * pct) / 100} = ${ans}.`,
      tags: ['percentage', 'increase'],
      time: 50,
    });
  },
  // 3 Percentage decrease
  (rng) => {
    const oldV = int(rng, 50, 150) * 10;
    const pct = pick(rng, [5, 10, 15, 20, 25]);
    const ans = oldV * (1 - pct / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(
      ans,
      [oldV - pct, (oldV * pct) / 100, oldV * (1 + pct / 100)],
      (n) => `₹${n}`,
    );
    return draft({
      subtopic: 'Percentage decrease',
      text: `The price of an article was ₹${oldV}. After a ${pct}% discount, what is the selling price?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `SP = ${oldV} × (1 − ${pct}/100) = ${ans}.`,
      solution: `Discount = (${pct}/100) × ${oldV} = ${(oldV * pct) / 100}.\nSelling price = ${oldV} − ${(oldV * pct) / 100} = ${ans}.`,
      tags: ['percentage', 'decrease', 'discount'],
      time: 50,
    });
  },
  // 4 What % is A of B
  (rng) => {
    const b = pick(rng, [50, 80, 100, 120, 200, 250]);
    const pct = pick(rng, [10, 20, 25, 30, 40, 50, 60]);
    const a = (b * pct) / 100;
    const ans = pct;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      Math.round((b / a) * 10) / 10,
      pct + 10,
      100 - pct,
    ]);
    return draft({
      subtopic: 'Percentage of a quantity',
      text: `${a} is what percent of ${b}?`,
      options: options.map((o) => `${o}%`),
      correctAnswer,
      expectedNumeric,
      explanation: `(${a}/${b}) × 100 = ${ans}%.`,
      solution: `Required % = (part/whole) × 100 = (${a}/${b}) × 100 = ${ans}%.`,
      tags: ['percentage', 'ratio-to-percent'],
      time: 45,
    });
  },
  // 5 Find the whole from a part %
  (rng) => {
    const pct = pick(rng, [20, 25, 40, 50]);
    const part = int(rng, 20, 80) * pct;
    const ans = (part * 100) / pct;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      part * pct,
      part + pct,
      (part * 100) / (pct + 5),
    ]);
    return draft({
      subtopic: 'Basic percentage',
      text: `If ${pct}% of a number is ${part}, what is the number?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `Number = ${part} × 100 ÷ ${pct} = ${ans}.`,
      solution: `${pct}% of N = ${part} ⇒ (${pct}/100)×N = ${part} ⇒ N = ${part} × 100/${pct} = ${ans}.`,
      tags: ['percentage', 'find-whole'],
      time: 50,
    });
  },
  // 6 Successive easy: + then +
  (rng) => {
    const start = int(rng, 20, 60) * 100;
    const p1 = pick(rng, [10, 20]);
    const p2 = pick(rng, [10, 20]);
    const mid = start * (1 + p1 / 100);
    const ans = mid * (1 + p2 / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      start * (1 + (p1 + p2) / 100),
      start + p1 + p2,
      mid,
    ]);
    return draft({
      subtopic: 'Successive percentage change',
      text: `A salary of ₹${start} is raised by ${p1}% and then raised again by ${p2}%. What is the new salary?`,
      options: options.map((o) => `₹${o}`),
      correctAnswer,
      expectedNumeric,
      explanation: `${start} × ${1 + p1 / 100} × ${1 + p2 / 100} = ${ans}.`,
      solution: `After first rise: ${start} × ${(1 + p1 / 100).toFixed(2)} = ${mid}.\nAfter second rise: ${mid} × ${(1 + p2 / 100).toFixed(2)} = ${ans}.\nDo not simply add ${p1}% + ${p2}%.`,
      tags: ['percentage', 'successive'],
      time: 60,
    });
  },
  // 7 Marks scored %
  (rng) => {
    const total = pick(rng, [50, 80, 100, 150, 200]);
    const pct = pick(rng, [40, 50, 60, 70, 75, 80]);
    const ans = (total * pct) / 100;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      total - pct,
      (total * (pct + 10)) / 100,
      pct,
    ]);
    return draft({
      subtopic: 'Percentage of a quantity',
      text: `In a test of ${total} marks, a student scored ${pct}%. How many marks did the student get?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `Marks = ${pct}% of ${total} = ${ans}.`,
      solution: `Marks = (${pct}/100) × ${total} = ${ans}.`,
      tags: ['percentage', 'marks'],
      time: 40,
    });
  },
  // 8 Remaining after spend
  (rng) => {
    const salary = int(rng, 20, 50) * 1000;
    const spend = pick(rng, [20, 25, 30, 40]);
    const ans = salary * (1 - spend / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      salary * (spend / 100),
      salary - spend,
      salary * (1 + spend / 100),
    ]);
    return draft({
      subtopic: 'Percentage decrease',
      text: `Meera earns ₹${salary} a month and spends ${spend}% of it. How much does she save?`,
      options: options.map((o) => `₹${o}`),
      correctAnswer,
      expectedNumeric,
      explanation: `Savings = ${100 - spend}% of ${salary} = ${ans}.`,
      solution: `Spent = (${spend}/100)×${salary} = ${(salary * spend) / 100}.\nSaved = ${salary} − ${(salary * spend) / 100} = ${ans}.`,
      tags: ['percentage', 'savings'],
      time: 45,
    });
  },
  // 9 Complement %
  (rng) => {
    const boys = pick(rng, [40, 45, 50, 55, 60]);
    const girls = 100 - boys;
    const { options, correctAnswer, expectedNumeric } = assemble(girls, [
      boys,
      Math.abs(boys - girls),
      100,
    ]);
    return draft({
      subtopic: 'Basic percentage',
      text: `In a class, ${boys}% of the students are boys. What percent are girls?`,
      options: options.map((o) => `${o}%`),
      correctAnswer,
      expectedNumeric,
      explanation: `Girls = 100% − ${boys}% = ${girls}%.`,
      solution: `Boys and girls together make 100% of the class.\nGirls % = 100 − ${boys} = ${girls}.`,
      tags: ['percentage', 'complement'],
      time: 35,
    });
  },
  // 10 Express fraction as %
  (rng) => {
    const pairs: Array<[number, number, number]> = [
      [1, 4, 25],
      [1, 5, 20],
      [3, 10, 30],
      [2, 5, 40],
      [3, 4, 75],
      [1, 2, 50],
    ];
    const [num, den, ans] = pick(rng, pairs);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      (num / den) * 10,
      num * den,
      100 - ans,
    ]);
    return draft({
      subtopic: 'Basic percentage',
      text: `Express ${num}/${den} as a percentage.`,
      options: options.map((o) => `${o}%`),
      correctAnswer,
      expectedNumeric,
      explanation: `(${num}/${den}) × 100 = ${ans}%.`,
      solution: `Percentage = (fraction) × 100 = (${num}/${den}) × 100 = ${ans}%.`,
      tags: ['percentage', 'fraction'],
      time: 40,
    });
  },
  // 11 Increase amount
  (rng) => {
    const base = int(rng, 15, 40) * 100;
    const pct = pick(rng, [5, 8, 10, 12, 15]);
    const ans = (base * pct) / 100;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      base + pct,
      base * (1 + pct / 100),
      pct,
    ]);
    return draft({
      subtopic: 'Percentage increase',
      text: `Find ${pct}% of ₹${base} (the increase amount only).`,
      options: options.map((o) => `₹${o}`),
      correctAnswer,
      expectedNumeric,
      explanation: `${pct}% of ${base} = ${ans}.`,
      solution: `Increase = (${pct}/100) × ${base} = ${ans}.`,
      tags: ['percentage', 'increase-amount'],
      time: 40,
    });
  },
  // 12 Compare two values as %
  (rng) => {
    const smaller = pick(rng, [20, 25, 30, 40, 50]);
    const larger = smaller * pick(rng, [2, 4, 5]);
    const ans = (smaller / larger) * 100;
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      (larger / smaller) * 100,
      smaller,
      100 - ans,
    ]);
    return draft({
      subtopic: 'Percentage of a quantity',
      text: `${smaller} is what percent of ${larger}?`,
      options: options.map((o) => `${o}%`),
      correctAnswer,
      expectedNumeric,
      explanation: `(${smaller}/${larger}) × 100 = ${ans}%.`,
      solution: `Required % = (${smaller}/${larger}) × 100 = ${ans}%.`,
      tags: ['percentage', 'comparison'],
      time: 45,
    });
  },
  // 13 Successive decrease
  (rng) => {
    const start = int(rng, 20, 50) * 100;
    const p1 = pick(rng, [10, 20]);
    const p2 = pick(rng, [10, 20]);
    const mid = start * (1 - p1 / 100);
    const ans = mid * (1 - p2 / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      start * (1 - (p1 + p2) / 100),
      mid,
      start - p1 - p2,
    ]);
    return draft({
      subtopic: 'Successive percentage change',
      text: `A value of ${start} falls by ${p1}% and then by another ${p2}%. What is the final value?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `${start} × ${(1 - p1 / 100).toFixed(2)} × ${(1 - p2 / 100).toFixed(2)} = ${ans}.`,
      solution: `After first fall: ${mid}.\nAfter second fall: ${ans}.\nNet fall is not simply ${p1 + p2}%.`,
      tags: ['percentage', 'successive-decrease'],
      time: 60,
    });
  },
  // 14 Percent more than
  (rng) => {
    const a = int(rng, 10, 30) * 10;
    const pct = pick(rng, [10, 20, 25, 50]);
    const ans = a * (1 + pct / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      a + pct,
      a * (pct / 100),
      a * (1 - pct / 100),
    ]);
    return draft({
      subtopic: 'Percentage increase',
      text: `What number is ${pct}% more than ${a}?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `${a} × (1 + ${pct}/100) = ${ans}.`,
      solution: `${pct}% of ${a} = ${(a * pct) / 100}.\nRequired number = ${a} + ${(a * pct) / 100} = ${ans}.`,
      tags: ['percentage', 'more-than'],
      time: 45,
    });
  },
  // 15 Percent less than
  (rng) => {
    const a = int(rng, 10, 40) * 10;
    const pct = pick(rng, [10, 20, 25]);
    const ans = a * (1 - pct / 100);
    const { options, correctAnswer, expectedNumeric } = assemble(ans, [
      a - pct,
      a * (pct / 100),
      a * (1 + pct / 100),
    ]);
    return draft({
      subtopic: 'Percentage decrease',
      text: `What number is ${pct}% less than ${a}?`,
      options,
      correctAnswer,
      expectedNumeric,
      explanation: `${a} × (1 − ${pct}/100) = ${ans}.`,
      solution: `${pct}% of ${a} = ${(a * pct) / 100}.\nRequired = ${a} − ${(a * pct) / 100} = ${ans}.`,
      tags: ['percentage', 'less-than'],
      time: 45,
    });
  },
];

function draft(args: {
  subtopic: string;
  text: string;
  options: string[];
  correctAnswer: number;
  expectedNumeric: number;
  explanation: string;
  solution: string;
  tags: string[];
  time: number;
  mathsCheckOverride?: number;
}): DraftQuestion {
  return {
    questionText: args.text,
    options: args.options,
    correctAnswer: args.correctAnswer,
    explanation: args.explanation,
    solution: args.solution,
    subject: 'maths',
    topic: 'percentages',
    subtopic: args.subtopic,
    difficulty: 'easy',
    tags: args.tags,
    estimatedTimeSeconds: args.time,
    sourceType: 'original_generated',
    sourceReference: SOURCE_REF,
    questionType: 'mcq',
    mathsCheck: {
      expectedNumeric: args.mathsCheckOverride ?? args.expectedNumeric,
      tolerance: 0.05,
    },
  };
}

/** Generate `count` original easy percentage drafts with distinct seeds. */
export function generatePercentageEasy(count: number, seed = 42): DraftQuestion[] {
  const out: DraftQuestion[] = [];
  const seen = new Set<string>();
  let attempt = 0;
  while (out.length < count && attempt < count * 40) {
    const rng = mulberry32(seed + attempt * 9973 + out.length * 131);
    const builder = builders[attempt % builders.length]!;
    try {
      const d = builder(rng);
      const pairs = d.options.map((o, i) => ({ o, correct: i === d.correctAnswer }));
      shuffleInPlace(rng, pairs);
      d.options = pairs.map((p) => p.o);
      d.correctAnswer = pairs.findIndex((p) => p.correct);
      const key = `${d.questionText}|${d.options.join('~')}`;
      if (seen.has(key)) {
        attempt++;
        continue;
      }
      seen.add(key);
      out.push(d);
    } catch {
      /* retry */
    }
    attempt++;
  }
  return out.slice(0, count);
}
