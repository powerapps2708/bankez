import type { Difficulty, SessionType } from '@wonderrank/shared-types';

const COIN_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 5,
  medium: 10,
  hard: 15,
};

const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 8,
  medium: 15,
  hard: 25,
};

export function xpRequiredForLevel(level: number): number {
  return Math.floor(100 * level ** 1.4);
}

export function comboMultiplier(consecutiveCorrect: number): number {
  if (consecutiveCorrect <= 2) return 1;
  if (consecutiveCorrect <= 4) return 1.25;
  if (consecutiveCorrect <= 6) return 1.5;
  if (consecutiveCorrect <= 8) return 1.75;
  if (consecutiveCorrect === 9) return 2;
  return 2.5;
}

export function comboLabel(consecutiveCorrect: number): string | null {
  if (consecutiveCorrect < 3) return null;
  if (consecutiveCorrect <= 4) return 'x2';
  if (consecutiveCorrect <= 6) return 'x3';
  if (consecutiveCorrect <= 8) return 'x4';
  if (consecutiveCorrect === 9) return 'x5';
  return 'ON FIRE';
}

export function economyEnabledForSession(sessionType: SessionType): boolean {
  return sessionType !== 'exam';
}

export function comboEnabledForSession(sessionType: SessionType): boolean {
  return ['mission', 'quest', 'game', 'challenge', 'arena'].includes(sessionType);
}

export function calculateAnswerReward(
  sessionType: SessionType,
  difficulty: Difficulty,
  consecutiveCorrect: number,
  isCorrect: boolean,
): { coins: number; xp: number; combo: number; comboLabel: string | null } {
  if (!isCorrect || !economyEnabledForSession(sessionType)) {
    return { coins: 0, xp: 0, combo: 0, comboLabel: null };
  }

  const baseCoins = COIN_BY_DIFFICULTY[difficulty];
  const baseXp = XP_BY_DIFFICULTY[difficulty];
  const mult = comboEnabledForSession(sessionType)
    ? comboMultiplier(consecutiveCorrect)
    : 1;

  return {
    coins: Math.floor(baseCoins * mult),
    xp: baseXp,
    combo: consecutiveCorrect,
    comboLabel: comboEnabledForSession(sessionType)
      ? comboLabel(consecutiveCorrect)
      : null,
  };
}

export function calculateLevelFromXp(totalXp: number): { level: number; xpInLevel: number; xpToNext: number } {
  let level = 1;
  let remaining = totalXp;

  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }

  return {
    level,
    xpInLevel: remaining,
    xpToNext: xpRequiredForLevel(level),
  };
}

export function calculateMastery(correctCount: number, attemptedCount: number): number | null {
  if (attemptedCount === 0) return null;
  return Math.floor((correctCount / attemptedCount) * 100);
}

/**
 * Price of a method hint. Deliberately at or above what a single correct answer
 * pays (5 easy / 10 medium / 15 hard) so buying a hint can never be a way to
 * farm coins, while still being affordable from one completed session.
 */
export { HINT_COST_COINS } from '@wonderrank/shared-types';

export const PRACTICE_COMPLETION_MIN_ANSWERED = 10;
export const PRACTICE_COMPLETION_BONUS = { coins: 20, xp: 30 };
export const PERFECT_SCORE_BONUS = { coins: 50, xp: 75 };

export interface SessionBonusLine {
  label: string;
  coins: number;
  xp: number;
}

/** Completion bonus only if at least one answer was correct. */
export function calculateCompletionBonus(
  answeredCount: number,
  correctCount: number,
): SessionBonusLine | null {
  if (correctCount <= 0) return null;
  if (answeredCount >= PRACTICE_COMPLETION_MIN_ANSWERED) {
    return {
      label: 'Session Complete Bonus',
      coins: PRACTICE_COMPLETION_BONUS.coins,
      xp: PRACTICE_COMPLETION_BONUS.xp,
    };
  }
  return null;
}

export function calculatePerfectBonus(correct: number, total: number): SessionBonusLine | null {
  if (total > 0 && correct === total) {
    return {
      label: 'Perfect Score!',
      coins: PERFECT_SCORE_BONUS.coins,
      xp: PERFECT_SCORE_BONUS.xp,
    };
  }
  return null;
}

export function calculatePracticeSubmitBonuses(
  correct: number,
  answered: number,
): SessionBonusLine[] {
  const lines: SessionBonusLine[] = [];
  const completion = calculateCompletionBonus(answered, correct);
  if (completion) lines.push(completion);
  const perfect = calculatePerfectBonus(correct, answered);
  if (perfect) lines.push(perfect);
  return lines;
}
