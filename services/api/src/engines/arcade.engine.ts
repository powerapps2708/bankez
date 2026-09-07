/**
 * Quick Maths — a 60 second mental-arithmetic sprint.
 *
 * This is a warm-up game, not an exam: every question is something a player can
 * do in their head in a second or two. Nothing here should feel like work.
 *
 * Questions are generated server-side and scoring is recomputed on submit, so
 * the client score is display-only.
 */

/** GameSession.sessionType used for arcade runs. */
export const QUICK_MATHS_SESSION_TYPE = 'quick_maths';

export const QUICK_MATHS_DURATION_SECONDS = 60;
/** Generated per run. More than anyone can finish in 60s, so nobody runs out. */
export const QUICK_MATHS_QUESTION_COUNT = 60;

/** Coins paid per correct answer. Unlimited plays, no daily ceiling. */
export const QUICK_MATHS_COINS_PER_CORRECT = 1;

/** A run submitted later than this is treated as tampered with. */
export const QUICK_MATHS_MAX_RUN_AGE_MS = 5 * 60 * 1000;

/**
 * Nobody reads a question and taps an option faster than this. Anything quicker
 * is scored as if it took this long, so a scripted run earns no speed bonus.
 */
export const QUICK_MATHS_MIN_PLAUSIBLE_MS = 350;

export interface QuickMathsQuestion {
  prompt: string;
  options: number[];
  answer: number;
}

/**
 * The client needs the answer index to flash correct/wrong the instant a player
 * taps — the game is unplayable without it. Scores are still recomputed here,
 * and implausibly fast timings earn nothing extra.
 */
export interface QuickMathsClientQuestion {
  prompt: string;
  options: number[];
  answerIndex: number;
}

export interface QuickMathsAnswer {
  /** Index into the run's question list. */
  index: number;
  /** Index into that question's options, or -1 for a skip. */
  selected: number;
  /** Milliseconds the player took on this question. */
  ms: number;
}

export interface QuickMathsScore {
  score: number;
  correct: number;
  wrong: number;
  answered: number;
  bestStreak: number;
  fastestMs: number | null;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)];
}

/**
 * Builds four options around the answer. Distractors sit close to the real
 * value so the question can't be solved by eyeballing magnitude.
 */
function buildOptions(answer: number): { options: number[]; answerIndex: number } {
  const spread = Math.max(1, Math.round(Math.abs(answer) * 0.12));
  const candidates = new Set<number>([answer]);

  let guard = 0;
  while (candidates.size < 4 && guard < 40) {
    guard++;
    const delta = randomInt(1, spread + 3) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate >= 0 && candidate !== answer) candidates.add(candidate);
  }
  // Degenerate case (tiny answers): pad upward so we always ship four choices.
  let pad = 1;
  while (candidates.size < 4) {
    candidates.add(answer + pad);
    pad++;
  }

  const options = [...candidates];
  for (let i = options.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { options, answerIndex: options.indexOf(answer) };
}

type Builder = () => { prompt: string; answer: number };

/** Instant recall — the opening questions and the safety net for a cold start. */
const WARMUP_BUILDERS: Builder[] = [
  () => {
    const a = randomInt(11, 59);
    const b = randomInt(11, 39);
    return { prompt: `${a} + ${b}`, answer: a + b };
  },
  () => {
    const a = randomInt(25, 99);
    const b = randomInt(11, 24);
    return { prompt: `${a} − ${b}`, answer: a - b };
  },
  () => {
    const a = randomInt(2, 10);
    const b = randomInt(2, 10);
    return { prompt: `${a} × ${b}`, answer: a * b };
  },
  () => {
    const b = randomInt(2, 10);
    const q = randomInt(2, 10);
    return { prompt: `${b * q} ÷ ${b}`, answer: q };
  },
  () => {
    const base = randomInt(2, 20) * 10;
    return { prompt: `Half of ${base}`, answer: base / 2 };
  },
];

/** Still comfortable head-maths — just a slightly wider range. */
const STEADY_BUILDERS: Builder[] = [
  () => {
    const a = randomInt(60, 240);
    const b = randomInt(15, 90);
    return { prompt: `${a} + ${b}`, answer: a + b };
  },
  () => {
    const a = randomInt(80, 200);
    const b = randomInt(20, 70);
    return { prompt: `${a} − ${b}`, answer: a - b };
  },
  () => {
    const a = randomInt(11, 20);
    const b = randomInt(2, 9);
    return { prompt: `${a} × ${b}`, answer: a * b };
  },
  () => {
    const pct = pick([10, 20, 25, 50]);
    const base = randomInt(2, 20) * 20;
    return { prompt: `${pct}% of ${base}`, answer: (base * pct) / 100 };
  },
  () => {
    const n = randomInt(11, 20);
    return { prompt: `${n}²`, answer: n * n };
  },
  () => {
    const base = randomInt(6, 60);
    return { prompt: `Double ${base}`, answer: base * 2 };
  },
];

/** Difficulty barely ramps — the game should stay a warm-up the whole minute. */
function buildersForIndex(index: number): Builder[] {
  if (index < 8) return WARMUP_BUILDERS;
  return [...WARMUP_BUILDERS, ...STEADY_BUILDERS];
}

export function generateQuickMathsRun(): QuickMathsQuestion[] {
  const questions: QuickMathsQuestion[] = [];

  for (let i = 0; i < QUICK_MATHS_QUESTION_COUNT; i++) {
    const { prompt, answer } = pick(buildersForIndex(i))();
    const { options } = buildOptions(answer);
    questions.push({ prompt, options, answer });
  }

  return questions;
}

export function toClientQuestions(questions: QuickMathsQuestion[]): QuickMathsClientQuestion[] {
  return questions.map((q) => ({
    prompt: q.prompt,
    options: q.options,
    answerIndex: q.options.indexOf(q.answer),
  }));
}

/**
 * Points reward speed and consistency: a fast answer is worth roughly twice a
 * slow one, and every 5 correct in a row adds a 0.25x multiplier up to 2x.
 * Wrong answers cost the streak but never subtract points — losing progress
 * you can see is discouraging enough.
 */
export function scoreQuickMathsRun(
  questions: QuickMathsQuestion[],
  answers: QuickMathsAnswer[],
): QuickMathsScore {
  let score = 0;
  let correct = 0;
  let wrong = 0;
  let streak = 0;
  let bestStreak = 0;
  let fastestMs: number | null = null;

  const seen = new Set<number>();

  for (const answer of answers) {
    const question = questions[answer.index];
    if (!question || seen.has(answer.index)) continue;
    seen.add(answer.index);

    if (answer.selected < 0 || answer.selected >= question.options.length) {
      streak = 0;
      continue;
    }

    const isCorrect = question.options[answer.selected] === question.answer;
    if (!isCorrect) {
      wrong++;
      streak = 0;
      continue;
    }

    correct++;
    streak++;
    bestStreak = Math.max(bestStreak, streak);

    const ms = Math.max(QUICK_MATHS_MIN_PLAUSIBLE_MS, Math.min(answer.ms, 60_000));
    if (fastestMs === null || ms < fastestMs) fastestMs = ms;

    const speedBonus = Math.max(0, Math.min(12, Math.round((2500 - ms) / 200)));
    const multiplier = 1 + Math.min(1, Math.floor(streak / 5) * 0.25);
    score += Math.round((10 + speedBonus) * multiplier);
  }

  return { score, correct, wrong, answered: seen.size, bestStreak, fastestMs };
}

/** One coin for every question you get right. No run or daily ceiling. */
export function coinsForQuickMathsRun(correct: number): number {
  return Math.max(0, correct) * QUICK_MATHS_COINS_PER_CORRECT;
}
