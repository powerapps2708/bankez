export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Built {
  /** The question stem as the learner reads it. */
  text: string;
  /** Correct option, already formatted. */
  correct: string;
  /**
   * Wrong options. These must be the answers a learner actually lands on after
   * a specific slip — using the wrong base, forgetting to add the overlap back,
   * reading the ratio the wrong way round. Generic "answer ± 7" padding is what
   * made the old bank guessable, so templates are expected to supply at least
   * three real ones.
   */
  mistakes: string[];
  explanation: string;
  /**
   * The worked solution, one step per entry, using this question's own numbers.
   * A learner who has paid for it should be able to follow the arithmetic all
   * the way through rather than be told a general principle and left to apply
   * it. The follow-up question is what checks whether the method stuck.
   */
  hint: string[];
}

export interface Ctx {
  rand: () => number;
  int: (lo: number, hi: number) => number;
  pick: <T>(arr: readonly T[]) => T;
}

export interface Template {
  key: string;
  difficulty: Difficulty;
  build: (c: Ctx) => Built;
}

/**
 * Deterministic RNG. The corpus is regenerated on every seed and rows are
 * de-duplicated by a hash of their text and options, so the same slot has to
 * produce the same question each time or reseeding would pile up near-copies.
 */
export function makeCtx(seed: string): Ctx {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    rand,
    int: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
  };
}

/** Returns a shuffled copy, used to vary which of the "other people" become distractors. */
export function shuffled<T>(c: Ctx, arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(c.rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function ratioOf(a: number, b: number): string {
  const g = gcd(a, b) || 1;
  return `${a / g}:${b / g}`;
}

/** The same pair reduced to lowest terms, for solutions that need the two numbers separately. */
export function ratioParts(a: number, b: number): [number, number] {
  const g = gcd(a, b) || 1;
  return [a / g, b / g];
}

export function fractionOf(n: number, d: number): string {
  const g = gcd(n, d) || 1;
  return `${n / g}/${d / g}`;
}

export function choose(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 0; i < r; i++) out = (out * (n - i)) / (i + 1);
  return Math.round(out);
}

export function permute(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
}

export function factorial(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}

/** Trims a computed value to at most 2 decimals without trailing zeros. */
export function num(n: number): string {
  const r = Math.round(n * 100) / 100;
  return String(r);
}

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function pct(n: number): string {
  return `${num(n)}%`;
}

export const NAMES = [
  'Amit', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Ananya', 'Rohit', 'Kavya',
  'Arjun', 'Meera', 'Karan', 'Divya', 'Nikhil', 'Pooja', 'Sanjay', 'Ritu',
] as const;

export const CITIES = [
  'Pune', 'Jaipur', 'Kochi', 'Indore', 'Nagpur', 'Bhopal', 'Surat', 'Patna',
] as const;

/**
 * Builds the final option list. Mistakes are tried in order, duplicates and
 * anything colliding with the correct answer are dropped, and the survivors are
 * shuffled. Templates that cannot field three distinct wrong answers are a bug,
 * so this throws rather than quietly padding with filler.
 */
export function assemble(c: Ctx, built: Built, where: string): { options: string[]; correctAnswer: number } {
  const seen = new Set([built.correct.trim()]);
  const wrong: string[] = [];
  for (const m of built.mistakes) {
    const v = m.trim();
    if (wrong.length === 3) break;
    if (!v || seen.has(v)) continue;
    if (v === '-0' || v.startsWith('₹-') || v.startsWith('-')) continue;
    seen.add(v);
    wrong.push(v);
  }

  if (wrong.length < 3) {
    throw new Error(
      `${where}: only ${wrong.length} usable distractors for "${built.text}" ` +
        `(correct ${built.correct}, offered ${JSON.stringify(built.mistakes)})`,
    );
  }

  const options = [built.correct.trim(), ...wrong];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(c.rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, correctAnswer: options.indexOf(built.correct.trim()) };
}
