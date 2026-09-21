import type { Difficulty } from '@wonderrank/shared-types';

export type GameModeSlug = 'speed-run' | 'survival' | 'boss-battle' | 'treasure-hunt' | 'standard';

export interface GameModeConfig {
  slug: GameModeSlug;
  name: string;
  description: string;
  timeLimitSeconds?: number;
  shields?: number;
  bossHp?: number;
  damagePerCorrect?: number;
  treasureSteps?: number;
}

export const GAME_MODE_CONFIGS: Record<GameModeSlug, GameModeConfig> = {
  standard: {
    slug: 'standard',
    name: 'Standard Run',
    description: 'Answer questions and pass the level threshold.',
  },
  'speed-run': {
    slug: 'speed-run',
    name: 'Speed Run',
    description: '60 seconds — maximize correct answers.',
    timeLimitSeconds: 60,
  },
  survival: {
    slug: 'survival',
    name: 'Survival',
    description: '3 shields. Wrong answers break a shield.',
    shields: 3,
  },
  'boss-battle': {
    slug: 'boss-battle',
    name: 'Boss Battle',
    description: 'Deal damage with correct answers. Defeat the boss!',
    bossHp: 100,
    damagePerCorrect: 25,
  },
  'treasure-hunt': {
    slug: 'treasure-hunt',
    name: 'Treasure Hunt',
    description: 'Find keys and unlock the vault.',
    treasureSteps: 3,
  },
};

export interface LevelPassCriteria {
  subject?: 'maths' | 'english' | 'reasoning';
  topic?: string;
  questionCount: number;
  minCorrect: number;
  difficulty?: Difficulty;
}

export interface LevelRewards {
  coins: number;
  xp: number;
}

export interface GameSessionGameState {
  gameModeSlug: GameModeSlug;
  levelId: string;
  shieldsRemaining?: number;
  bossHpRemaining?: number;
  bossMaxHp?: number;
  correctCount: number;
  wrongCount: number;
  ended?: boolean;
  endReason?: 'passed' | 'failed' | 'timeout' | 'no_shields';
}

export function initialGameState(
  gameModeSlug: GameModeSlug,
  levelId: string,
): GameSessionGameState {
  const config = GAME_MODE_CONFIGS[gameModeSlug];
  return {
    gameModeSlug,
    levelId,
    shieldsRemaining: config.shields,
    bossHpRemaining: config.bossHp,
    bossMaxHp: config.bossHp,
    correctCount: 0,
    wrongCount: 0,
  };
}

export function applyAnswerToGameState(
  state: GameSessionGameState,
  isCorrect: boolean,
): GameSessionGameState {
  const config = GAME_MODE_CONFIGS[state.gameModeSlug];
  const next = { ...state };

  if (isCorrect) {
    next.correctCount += 1;
    if (config.damagePerCorrect && next.bossHpRemaining != null) {
      next.bossHpRemaining = Math.max(0, next.bossHpRemaining - config.damagePerCorrect);
    }
  } else {
    next.wrongCount += 1;
    if (config.shields != null && next.shieldsRemaining != null && next.shieldsRemaining > 0) {
      next.shieldsRemaining -= 1;
    }
  }

  return next;
}

export function evaluateLevelPass(
  gameModeSlug: GameModeSlug,
  gameState: GameSessionGameState,
  passCriteria: LevelPassCriteria,
): { passed: boolean; reason: string } {
  const config = GAME_MODE_CONFIGS[gameModeSlug];

  if (gameModeSlug === 'survival' && (gameState.shieldsRemaining ?? 0) <= 0) {
    return {
      passed: gameState.correctCount >= passCriteria.minCorrect,
      reason: 'Session complete',
    };
  }

  if (gameModeSlug === 'boss-battle' && (gameState.bossHpRemaining ?? 1) <= 0) {
    return { passed: true, reason: 'Boss defeated!' };
  }

  if (gameState.correctCount >= passCriteria.minCorrect) {
    return { passed: true, reason: 'Level passed!' };
  }

  if (config.shields != null && (gameState.shieldsRemaining ?? 0) <= 0) {
    return { passed: false, reason: 'All shields lost' };
  }

  return { passed: false, reason: 'Keep going' };
}

export function isGameSessionEnded(
  gameModeSlug: GameModeSlug,
  gameState: GameSessionGameState,
  passCriteria: LevelPassCriteria,
  questionsAnswered: number,
): boolean {
  const config = GAME_MODE_CONFIGS[gameModeSlug];
  const evalResult = evaluateLevelPass(gameModeSlug, gameState, passCriteria);

  if (evalResult.passed) return true;
  if (gameModeSlug === 'boss-battle' && (gameState.bossHpRemaining ?? 1) <= 0) return true;
  if (config.shields != null && (gameState.shieldsRemaining ?? 0) <= 0) return true;
  if (questionsAnswered >= passCriteria.questionCount) return true;
  return false;
}
