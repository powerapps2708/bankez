export type Subject = 'maths' | 'english' | 'reasoning';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type SessionType =
  | 'practice'
  | 'mission'
  | 'quest'
  | 'exam'
  | 'game'
  | 'challenge'
  | 'arena';

export type QuestType = 'daily' | 'weakness' | 'analytics' | 'world' | 'treasure' | 'boss';

export type QuestStatus = 'discovered' | 'in_progress' | 'completed' | 'abandoned';

export interface QuestionOption {
  text: string;
}

export interface Question {
  id: string;
  questionText: string;
  options: string[];
  subject: Subject;
  topic: string;
  examBody?: string;
  examYear?: number;
  paperLabel?: string;
  questionNumber?: number;
  pyqSource?: string;
  /** demo = synthetic seed; pyq = built on a real paper's pattern; practice = original */
  questionKind?: 'demo' | 'pyq' | 'practice';
  difficulty: Difficulty;
  explanation?: string;
  /** Whether a method hint can be bought for this question. */
  hasHint?: boolean;
}

export interface HintResult {
  hint: string;
  coinsSpent: number;
  coinBalance: number;
}

/**
 * Coin price of a method hint. Shared so the button can show the cost before
 * the server is asked to charge it.
 */
export const HINT_COST_COINS = 15;

/** Session types where a hint can be bought. Timed exams and boss fights are excluded. */
export const HINT_ENABLED_SESSIONS: SessionType[] = ['practice', 'mission', 'quest'];

/** How many questions one practice round serves. */
export const PRACTICE_ROUND_SIZE = 10;

export interface QuestionWithAnswer extends Question {
  correctAnswer: number;
}

export interface PlayerSummary {
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  streak: number;
}

export interface MissionSummary {
  id: string;
  title: string;
  progress: number;
  total: number;
  completed: boolean;
  rewards: { coins: number; xp: number };
}

export interface QuestSummary {
  id: string;
  type: QuestType;
  title: string;
  progress: number;
  total: number;
  rewards: { coins: number; xp: number };
}

export interface SkillToLevelUp {
  topic: string;
  name: string;
  subject: Subject;
  mastery: number;
  masteryTarget: number;
  /** Correct answers in a row still needed to reach masteryTarget. */
  correctAnswersToMastery: number;
  questId?: string;
}

export interface HomeAggregate {
  player: PlayerSummary;
  character: {
    equippedLayers: CharacterLayers;
  };
  dailyMission: MissionSummary;
  activeQuest: QuestSummary | null;
  skillsToLevelUp: SkillToLevelUp[];
  stats: {
    questionsToday: number;
    accuracy: number;
  };
}

export interface CharacterLayers {
  faceId?: string;
  hairId?: string;
  outfitId?: string;
  armorId?: string;
  accessoryIds?: string[];
  effectId?: string;
  frameId?: string;
}

export interface AnswerFeedback {
  isCorrect: boolean;
  correctAnswer: number;
  explanation?: string | null;
  /** Step-by-step worked solution when available. */
  solution?: string | null;
  coinsEarned: number;
  xpEarned: number;
  combo?: number;
  comboLabel?: string | null;
  newQuest?: { id: string; title: string } | null;
  /**
   * Extra drill appended to the session because a hint was bought on this
   * question — same template, different numbers.
   */
  followUpQuestion?: Question | null;
}

export interface PracticeSessionStart {
  sessionId: string;
  sessionType: SessionType;
  questions: Question[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    retryable?: boolean;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface AuthUser {
  id: string;
  shortId?: string;
  displayName: string;
  email?: string;
  isGuest?: boolean;
  targetExam?: string;
  focusSubjects?: Subject[];
  onboardingComplete?: boolean;
}

export interface BookmarkItem {
  questionId: string;
  bookmarkedAt: string;
  question: Question;
}

export type LevelStatus = 'completed' | 'current' | 'locked';

export type GameModeSlug =
  | 'standard'
  | 'speed-run'
  | 'survival'
  | 'boss-battle'
  | 'treasure-hunt';

export interface MapLevel {
  id: string;
  levelNumber: number;
  title: string;
  type: string;
  gameModeSlug: GameModeSlug;
  gameModeName: string;
  status: LevelStatus;
  rewards: { coins: number; xp: number };
  isBoss: boolean;
  isTreasure: boolean;
}

export interface MapWorld {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  unlockPlayerLevel: number;
  themeAssetKey: string;
  unlocked: boolean;
  levels: MapLevel[];
}

export interface WorldMapData {
  playerLevel: number;
  currentLevelId: string | null;
  worlds: MapWorld[];
}

export interface LockerItem {
  id: string;
  category: string;
  name: string;
  rarity: string;
  unlockType: string;
  coinPrice?: number;
  assetKey: string;
  owned: boolean;
  equipped: boolean;
  purchasable: boolean;
}

export interface LockerData {
  coins: number;
  equippedLayers: CharacterLayers;
  categories: Record<string, LockerItem[]>;
  items: LockerItem[];
}

export interface ChallengeParticipant {
  userId: string;
  displayName: string;
  score: number;
  coinsEarned?: number;
  finished: boolean;
  isYou?: boolean;
}

export interface ChallengeLobby {
  id: string;
  code: string;
  subject: string;
  questionCount: number;
  durationMinutes: number;
  status: string;
  isCreator: boolean;
  maxPlayers?: number;
  isPublic?: boolean;
  winnerId?: string | null;
  participants: ChallengeParticipant[];
}

export interface OpenChallengeLobby {
  id: string;
  code: string;
  subject: string;
  questionCount: number;
  durationMinutes: number;
  maxPlayers: number;
  playerCount: number;
  hostName: string;
  hostShortId?: string | null;
}

export interface BuildingCatalogItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  categoryLabel?: string;
  zone: 'land' | 'arena' | 'interior';
  coinPrice: number;
  unlockLevel: number;
  assetKey: string;
  modelGlb?: string;
  description?: string;
  rarity?: string;
  emoji: string;
  width: number;
  height: number;
  hasInterior?: boolean;
  interiorWidth?: number | null;
  interiorHeight?: number | null;
  placementTags?: string[];
  isProtected?: boolean;
  unlocked: boolean;
  purchasable?: boolean;
}

export interface WorldPlacement {
  id: string;
  buildingId: string;
  zone: 'land' | 'arena';
  gridX: number;
  gridY: number;
  rotation: number;
  building: {
    slug: string;
    name: string;
    emoji: string;
    assetKey: string;
    modelGlb?: string;
    width: number;
    height: number;
    category: string;
    hasInterior?: boolean;
    interiorWidth?: number | null;
    interiorHeight?: number | null;
  };
}

export interface InteriorPlacement {
  id: string;
  itemId: string;
  gridX: number;
  gridY: number;
  rotation: number;
  item: {
    slug: string;
    name: string;
    emoji: string;
    assetKey: string;
    modelGlb?: string;
    width: number;
    height: number;
    category: string;
  };
}

export interface InteriorRoomData {
  layoutId: string;
  buildingName: string;
  buildingEmoji: string;
  gridWidth: number;
  gridHeight: number;
  placements: InteriorPlacement[];
  catalog: BuildingCatalogItem[];
  coins?: number;
}

export interface MyWorldData {
  isOwner: boolean;
  owner: {
    id: string;
    displayName: string;
    level: number;
    streak: number;
  };
  land: {
    tier: number;
    label: string;
    gridWidth: number;
    gridHeight: number;
  };
  arena: {
    label: string;
    gridWidth: number;
    gridHeight: number;
  };
  coins?: number;
  character: CharacterLayers | null;
  landPlacements: WorldPlacement[];
  arenaPlacements: WorldPlacement[];
  /** @deprecated use landPlacements */
  placements?: WorldPlacement[];
  catalog?: BuildingCatalogItem[];
  stats: {
    landCount: number;
    arenaCount: number;
    buildingCount: number;
  };
}
