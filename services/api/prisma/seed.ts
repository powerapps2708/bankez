import { PrismaClient } from '@prisma/client';
import {
  generateAllPyqQuestions,
  pyqDraftToDbRow,
  PYQ_TOTAL_QUESTIONS,
} from './pyq-corpus.js';

const prisma = new PrismaClient();

function istToday(): Date {
  const str = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return new Date(str);
}

const REWARD_RULES = [
  { eventType: 'correct_easy', xpAmount: 8, coinAmount: 5 },
  { eventType: 'correct_medium', xpAmount: 15, coinAmount: 10 },
  { eventType: 'correct_hard', xpAmount: 25, coinAmount: 15 },
  { eventType: 'daily_mission_complete', xpAmount: 120, coinAmount: 100 },
  { eventType: 'weakness_quest_complete', xpAmount: 100, coinAmount: 50 },
  { eventType: 'game_entry_reward', xpAmount: 50, coinAmount: 100 },
  { eventType: 'practice_session_complete', xpAmount: 30, coinAmount: 20 },
  { eventType: 'mock_test_complete', xpAmount: 100, coinAmount: 0 },
];

const SKILL_NODES = [
  { subject: 'maths', name: 'Percentages', slug: 'percentages', sortOrder: 1 },
  { subject: 'maths', name: 'Ratio & Proportion', slug: 'ratio', sortOrder: 2 },
  { subject: 'maths', name: 'Profit & Loss', slug: 'profit_loss', sortOrder: 3 },
  { subject: 'maths', name: 'Simple & Compound Interest', slug: 'interest', sortOrder: 4 },
  { subject: 'maths', name: 'Time & Work', slug: 'time_work', sortOrder: 5 },
  { subject: 'maths', name: 'Time, Speed & Distance', slug: 'time_speed_distance', sortOrder: 6 },
  { subject: 'maths', name: 'Averages', slug: 'averages', sortOrder: 7 },
  { subject: 'maths', name: 'Mixtures & Alligations', slug: 'mixtures', sortOrder: 8 },
  { subject: 'maths', name: 'Linear Equations', slug: 'linear_equations', sortOrder: 9 },
  { subject: 'maths', name: 'Quadratic Equations', slug: 'quadratic_equations', sortOrder: 10 },
  { subject: 'maths', name: 'Simplification', slug: 'simplification', sortOrder: 11 },
  { subject: 'maths', name: 'Number Series', slug: 'number_series', sortOrder: 12 },
  { subject: 'maths', name: 'Probability', slug: 'probability', sortOrder: 13 },
  { subject: 'maths', name: 'Permutation & Combination', slug: 'permutation_combination', sortOrder: 14 },
  { subject: 'maths', name: 'DI — Tables', slug: 'di_tables', sortOrder: 15 },
  { subject: 'maths', name: 'DI — Bar Charts', slug: 'di_bar', sortOrder: 16 },
  { subject: 'maths', name: 'DI — Pie Charts', slug: 'di_pie', sortOrder: 17 },
  { subject: 'maths', name: 'DI — Line Graphs', slug: 'di_line', sortOrder: 18 },
  { subject: 'maths', name: 'DI — Caselets', slug: 'di_caselets', sortOrder: 19 },
  { subject: 'english', name: 'Reading Comprehension', slug: 'reading_comprehension', sortOrder: 1 },
  { subject: 'english', name: 'Error Spotting', slug: 'error_spotting', sortOrder: 2 },
  { subject: 'english', name: 'Fill in the Blanks', slug: 'fill_blanks', sortOrder: 3 },
  { subject: 'english', name: 'Cloze Test', slug: 'cloze_test', sortOrder: 4 },
  { subject: 'english', name: 'Sentence Improvement', slug: 'sentence_improvement', sortOrder: 5 },
  { subject: 'english', name: 'Para Jumbles', slug: 'para_jumbles', sortOrder: 6 },
  { subject: 'english', name: 'Vocabulary', slug: 'vocabulary', sortOrder: 7 },
  { subject: 'english', name: 'Word Usage', slug: 'word_usage', sortOrder: 8 },
  { subject: 'reasoning', name: 'Seating Arrangement', slug: 'seating_arrangement', sortOrder: 1 },
  { subject: 'reasoning', name: 'Floor Puzzles', slug: 'floor_puzzles', sortOrder: 2 },
  { subject: 'reasoning', name: 'Box Puzzles', slug: 'box_puzzles', sortOrder: 3 },
  { subject: 'reasoning', name: 'Syllogism', slug: 'syllogism', sortOrder: 4 },
  { subject: 'reasoning', name: 'Inequality', slug: 'inequality', sortOrder: 5 },
  { subject: 'reasoning', name: 'Blood Relations', slug: 'blood_relations', sortOrder: 6 },
  { subject: 'reasoning', name: 'Direction Sense', slug: 'direction_sense', sortOrder: 7 },
  { subject: 'reasoning', name: 'Coding-Decoding', slug: 'coding_decoding', sortOrder: 8 },
  { subject: 'reasoning', name: 'Order & Ranking', slug: 'order_ranking', sortOrder: 9 },
  { subject: 'reasoning', name: 'Input-Output', slug: 'input_output', sortOrder: 10 },
  { subject: 'reasoning', name: 'Data Sufficiency', slug: 'data_sufficiency', sortOrder: 11 },
];

const STARTER_COSMETICS = [
  { category: 'hair', name: 'Short Classic', rarity: 'common', unlockType: 'starter', assetKey: 'hair-01' },
  { category: 'outfit', name: 'Starter Student', rarity: 'common', unlockType: 'starter', assetKey: 'outfit-starter' },
  { category: 'face', name: 'Face 01', rarity: 'common', unlockType: 'starter', assetKey: 'face-01' },
];

const SHOP_COSMETICS = [
  { category: 'hair', name: 'Neon Spike', rarity: 'rare', unlockType: 'coin', coinPrice: 120, assetKey: 'hair-neon' },
  { category: 'hair', name: 'Banker Fade', rarity: 'uncommon', unlockType: 'coin', coinPrice: 80, assetKey: 'hair-fade' },
  { category: 'outfit', name: 'Quant Jacket', rarity: 'rare', unlockType: 'coin', coinPrice: 200, assetKey: 'outfit-quant' },
  { category: 'outfit', name: 'Exam Warrior', rarity: 'uncommon', unlockType: 'coin', coinPrice: 150, assetKey: 'outfit-warrior' },
  { category: 'armor', name: 'Bronze Guard', rarity: 'uncommon', unlockType: 'coin', coinPrice: 180, assetKey: 'armor-bronze' },
  { category: 'armor', name: 'Vault Plate', rarity: 'epic', unlockType: 'coin', coinPrice: 350, assetKey: 'armor-vault' },
  { category: 'effect', name: 'Coin Sparkle', rarity: 'rare', unlockType: 'coin', coinPrice: 250, assetKey: 'effect-sparkle' },
  { category: 'frame', name: 'Champion Ring', rarity: 'epic', unlockType: 'coin', coinPrice: 300, assetKey: 'frame-champion' },
  { category: 'accessory', name: 'Scholar Glasses', rarity: 'common', unlockType: 'coin', coinPrice: 60, assetKey: 'acc-glasses' },
  { category: 'face', name: 'Face 02', rarity: 'uncommon', unlockType: 'coin', coinPrice: 50, assetKey: 'face-02' },
  { category: 'face', name: 'Warm Glow', rarity: 'common', unlockType: 'coin', coinPrice: 50, assetKey: 'face-03' },
];

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function clearPyqQuestionDependents(questionIds: string[]) {
  if (questionIds.length === 0) return;
  await prisma.dailyMissionQuestion.deleteMany({ where: { questionId: { in: questionIds } } });
  await prisma.mockTestQuestion.deleteMany({ where: { questionId: { in: questionIds } } });
  await prisma.bookmark.deleteMany({ where: { questionId: { in: questionIds } } });
}

async function importPyqCorpus() {
  const existingPyq = await prisma.question.count({ where: { examBody: { not: null } } });
  if (existingPyq >= PYQ_TOTAL_QUESTIONS) {
    console.log(`PYQ bank already seeded (${existingPyq} rows), skipping import.`);
    return existingPyq;
  }

  const stalePyqIds = (
    await prisma.question.findMany({
      where: { examBody: { not: null } },
      select: { id: true },
    })
  ).map((q) => q.id);

  if (stalePyqIds.length > 0) {
    await clearPyqQuestionDependents(stalePyqIds);
    await prisma.question.deleteMany({ where: { id: { in: stalePyqIds } } });
  }

  const drafts = generateAllPyqQuestions();
  console.log(`Importing ${PYQ_TOTAL_QUESTIONS} PYQ drafts (${drafts.length} generated)...`);

  const BATCH = 150;
  let imported = 0;
  for (let i = 0; i < drafts.length; i += BATCH) {
    const batch = drafts.slice(i, i + BATCH).map(pyqDraftToDbRow);
    const result = await prisma.question.createMany({ data: batch, skipDuplicates: true });
    imported += result.count;
  }

  console.log(`PYQ import complete: ${imported} new rows (${await prisma.question.count()} total in DB)`);
  return imported;
}

async function seedDailyMissions() {
  const all = await prisma.question.findMany({
    where: { isActive: true },
    select: { id: true },
  });
  const shuffled = shuffleIds(all.map((q) => q.id));
  let offset = 0;

  for (let day = 0; day < 30; day++) {
    const date = istToday();
    date.setDate(date.getDate() + day);

    const picks = shuffled.slice(offset, offset + 10);
    offset += 10;
    if (picks.length < 10) break;

    const mission = await prisma.dailyMission.upsert({
      where: { scheduledDate: date },
      create: {
        scheduledDate: date,
        title: day === 0 ? 'CRACK 10 PYQs' : `Daily PYQ Sprint — Day ${day + 1}`,
        questionCount: 10,
        rewards: { coins: 100, xp: 120 },
        isPublished: true,
      },
      update: {
        title: day === 0 ? 'CRACK 10 PYQs' : `Daily PYQ Sprint — Day ${day + 1}`,
        questionCount: 10,
        isPublished: true,
      },
    });

    await prisma.dailyMissionQuestion.deleteMany({ where: { missionId: mission.id } });
    for (let i = 0; i < picks.length; i++) {
      await prisma.dailyMissionQuestion.create({
        data: { missionId: mission.id, questionId: picks[i], sortOrder: i + 1 },
      });
    }
  }
}

const MOCK_TEST_DEFS = [
  { title: 'IBPS PO Full Mock #1', examType: 'IBPS PO', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'IBPS PO Full Mock #2', examType: 'IBPS PO', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'SBI PO Full Mock #1', examType: 'SBI PO', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'IBPS Clerk Full Mock #1', examType: 'IBPS Clerk', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Quant Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 30, sections: { maths: 40 } },
  { title: 'English Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 25, sections: { english: 40 } },
  { title: 'Reasoning Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 30, sections: { reasoning: 40 } },
  { title: 'RBI Grade B Phase I Mock', examType: 'RBI Grade B', total: 80, duration: 45, sections: { maths: 30, english: 25, reasoning: 25 } },
];

async function seedMockTests() {
  const bySubject = {
    maths: shuffleIds(
      (await prisma.question.findMany({ where: { subject: 'maths', isActive: true }, select: { id: true } })).map((q) => q.id),
    ),
    english: shuffleIds(
      (await prisma.question.findMany({ where: { subject: 'english', isActive: true }, select: { id: true } })).map((q) => q.id),
    ),
    reasoning: shuffleIds(
      (await prisma.question.findMany({ where: { subject: 'reasoning', isActive: true }, select: { id: true } })).map((q) => q.id),
    ),
  };

  const used = new Set<string>();
  const takeUnique = (pool: string[], count: number): string[] => {
    const picks: string[] = [];
    for (const id of pool) {
      if (used.has(id)) continue;
      picks.push(id);
      used.add(id);
      if (picks.length >= count) break;
    }
    return picks;
  };

  for (const def of MOCK_TEST_DEFS) {
    const existing = await prisma.mockTest.findFirst({ where: { title: def.title } });
    if (existing) continue;

    const test = await prisma.mockTest.create({
      data: {
        title: def.title,
        examType: def.examType,
        durationMinutes: def.duration,
        totalQuestions: def.total,
        negativeMarking: 0.25,
        isExamMode: true,
        isActive: true,
        sections: def.sections,
      },
    });

    const questionIds: string[] = [];
    for (const [subject, count] of Object.entries(def.sections)) {
      const picks = takeUnique(bySubject[subject as keyof typeof bySubject], count);
      questionIds.push(...picks);
    }

    for (let i = 0; i < questionIds.length; i++) {
      await prisma.mockTestQuestion.create({
        data: { mockTestId: test.id, questionId: questionIds[i], sortOrder: i + 1 },
      });
    }
  }
}

const GAME_MODES = [
  { slug: 'standard', name: 'Standard Run', description: 'Pass the question threshold.', config: {} },
  { slug: 'speed-run', name: 'Speed Run', description: '60 seconds max.', config: { timeLimitSeconds: 60 } },
  { slug: 'survival', name: 'Survival', description: '3 mistake shields.', config: { shields: 3 } },
  { slug: 'boss-battle', name: 'Boss Battle', description: 'Defeat the boss with correct answers.', config: { bossHp: 100, damagePerCorrect: 25 } },
  { slug: 'treasure-hunt', name: 'Treasure Hunt', description: 'Unlock the vault.', config: { treasureSteps: 3 } },
];

const WORLDS: Array<{
  slug: string;
  name: string;
  sortOrder: number;
  unlockPlayerLevel: number;
  themeAssetKey: string;
  levels: Array<{
    n: number;
    title: string;
    type: string;
    mode: string;
    subject: string;
    topic?: string;
    count: number;
    min: number;
    coins: number;
    xp: number;
  }>;
}> = [
  { slug: 'starter-station', name: 'Starter Station', sortOrder: 1, unlockPlayerLevel: 1, themeAssetKey: 'world-starter', levels: [
    { n: 1, title: 'First Steps', type: 'normal', mode: 'standard', subject: 'maths', topic: 'percentages', count: 5, min: 3, coins: 30, xp: 40 },
    { n: 2, title: 'Warm Up', type: 'normal', mode: 'standard', subject: 'english', topic: 'error_spotting', count: 5, min: 3, coins: 35, xp: 45 },
    { n: 3, title: 'Station Boss', type: 'boss', mode: 'boss-battle', subject: 'maths', topic: 'ratio', count: 6, min: 4, coins: 80, xp: 100 },
  ]},
  { slug: 'quant-city', name: 'Quant City', sortOrder: 2, unlockPlayerLevel: 3, themeAssetKey: 'world-quant', levels: [
    { n: 1, title: 'Percent Street', type: 'normal', mode: 'standard', subject: 'maths', topic: 'percentages', count: 5, min: 3, coins: 40, xp: 50 },
    { n: 2, title: 'Ratio Road', type: 'normal', mode: 'standard', subject: 'maths', topic: 'ratio', count: 5, min: 3, coins: 45, xp: 55 },
    { n: 3, title: 'Quant Boss', type: 'boss', mode: 'boss-battle', subject: 'maths', topic: 'probability', count: 6, min: 4, coins: 100, xp: 120 },
  ]},
  { slug: 'reasoning-road', name: 'Reasoning Road', sortOrder: 3, unlockPlayerLevel: 5, themeAssetKey: 'world-reasoning', levels: [
    { n: 1, title: 'Logic Lane', type: 'normal', mode: 'standard', subject: 'reasoning', topic: 'syllogism', count: 5, min: 3, coins: 40, xp: 50 },
    { n: 2, title: 'Puzzle Plaza', type: 'normal', mode: 'standard', subject: 'reasoning', topic: 'seating_arrangement', count: 5, min: 3, coins: 45, xp: 55 },
    { n: 3, title: 'Reasoning Rush', type: 'challenge', mode: 'survival', subject: 'reasoning', topic: 'syllogism', count: 8, min: 4, coins: 70, xp: 90 },
  ]},
  { slug: 'english-avenue', name: 'English Avenue', sortOrder: 4, unlockPlayerLevel: 6, themeAssetKey: 'world-english', levels: [
    { n: 1, title: 'Grammar Gate', type: 'normal', mode: 'standard', subject: 'english', topic: 'error_spotting', count: 5, min: 3, coins: 40, xp: 50 },
    { n: 2, title: 'Reading Row', type: 'normal', mode: 'standard', subject: 'english', topic: 'reading_comprehension', count: 5, min: 3, coins: 45, xp: 55 },
    { n: 3, title: 'Avenue Vault', type: 'treasure', mode: 'treasure-hunt', subject: 'english', topic: 'reading_comprehension', count: 6, min: 4, coins: 90, xp: 110 },
  ]},
  { slug: 'speed-arena', name: 'Speed Arena', sortOrder: 5, unlockPlayerLevel: 8, themeAssetKey: 'world-speed', levels: [
    { n: 1, title: 'Sprint 60', type: 'challenge', mode: 'speed-run', subject: 'maths', count: 10, min: 5, coins: 60, xp: 80 },
    { n: 2, title: 'Blitz Round', type: 'challenge', mode: 'speed-run', subject: 'reasoning', count: 10, min: 5, coins: 70, xp: 90 },
  ]},
  { slug: 'banking-district', name: 'Banking District', sortOrder: 6, unlockPlayerLevel: 10, themeAssetKey: 'world-banking', levels: [
    { n: 1, title: 'Mixed Mock I', type: 'normal', mode: 'standard', subject: 'maths', count: 6, min: 4, coins: 50, xp: 65 },
    { n: 2, title: 'Mixed Mock II', type: 'normal', mode: 'standard', subject: 'english', count: 6, min: 4, coins: 55, xp: 70 },
  ]},
  { slug: 'master-vault', name: 'Master Vault', sortOrder: 7, unlockPlayerLevel: 12, themeAssetKey: 'world-vault', levels: [
    { n: 1, title: 'Hard Mode', type: 'challenge', mode: 'survival', subject: 'maths', topic: 'probability', count: 8, min: 5, coins: 80, xp: 100 },
    { n: 2, title: 'Golden Vault', type: 'treasure', mode: 'treasure-hunt', subject: 'maths', topic: 'probability', count: 6, min: 5, coins: 120, xp: 150 },
  ]},
  { slug: 'bank-tower', name: 'Bank Tower', sortOrder: 8, unlockPlayerLevel: 15, themeAssetKey: 'world-tower', levels: [
    { n: 1, title: 'Tower Climb', type: 'normal', mode: 'standard', subject: 'reasoning', count: 6, min: 4, coins: 70, xp: 90 },
    { n: 2, title: 'Final Boss', type: 'boss', mode: 'boss-battle', subject: 'maths', topic: 'probability', count: 8, min: 5, coins: 200, xp: 250 },
  ]},
];

async function seedGameWorld() {
  for (const mode of GAME_MODES) {
    await prisma.gameMode.upsert({
      where: { slug: mode.slug },
      create: mode,
      update: { name: mode.name, description: mode.description, config: mode.config },
    });
  }

  for (const world of WORLDS) {
    const row = await prisma.world.upsert({
      where: { slug: world.slug },
      create: {
        slug: world.slug,
        name: world.name,
        sortOrder: world.sortOrder,
        unlockPlayerLevel: world.unlockPlayerLevel,
        themeAssetKey: world.themeAssetKey,
      },
      update: {
        name: world.name,
        sortOrder: world.sortOrder,
        unlockPlayerLevel: world.unlockPlayerLevel,
        themeAssetKey: world.themeAssetKey,
      },
    });

    for (const lvl of world.levels) {
      const existing = await prisma.level.findFirst({
        where: { worldId: row.id, levelNumber: lvl.n },
      });
      const data = {
        worldId: row.id,
        levelNumber: lvl.n,
        title: lvl.title,
        type: lvl.type,
        gameModeSlug: lvl.mode,
        passCriteria: {
          subject: lvl.subject,
          topic: lvl.topic,
          questionCount: lvl.count,
          minCorrect: lvl.min,
        },
        rewards: { coins: lvl.coins, xp: lvl.xp },
      };
      if (existing) {
        await prisma.level.update({ where: { id: existing.id }, data });
      } else {
        await prisma.level.create({ data });
      }
    }
  }
}

const BUILDINGS = [
  // ── LAND: houses & structures ──
  { slug: 'starter-tent', name: 'Study Tent', category: 'house', zone: 'land', coinPrice: 0, unlockLevel: 1, assetKey: 'bld-tent', emoji: '⛺', width: 2, height: 2, hasInterior: true, interiorWidth: 4, interiorHeight: 4 },
  { slug: 'starter-house', name: 'Starter House', category: 'house', zone: 'land', coinPrice: 150, unlockLevel: 5, assetKey: 'bld-house', emoji: '🏠', width: 3, height: 3, hasInterior: true, interiorWidth: 5, interiorHeight: 5 },
  { slug: 'cozy-cottage', name: 'Cozy Cottage', category: 'house', zone: 'land', coinPrice: 280, unlockLevel: 10, assetKey: 'bld-cottage', emoji: '🏡', width: 4, height: 3, hasInterior: true, interiorWidth: 6, interiorHeight: 5 },
  { slug: 'corner-shop', name: 'Corner Shop', category: 'shop', zone: 'land', coinPrice: 220, unlockLevel: 8, assetKey: 'bld-shop', emoji: '🏪', width: 3, height: 2, hasInterior: true, interiorWidth: 5, interiorHeight: 4 },
  { slug: 'pet-house', name: 'Pet House', category: 'pet', zone: 'land', coinPrice: 90, unlockLevel: 3, assetKey: 'bld-pethouse', emoji: '🐾', width: 2, height: 2, hasInterior: false },
  // ── LAND: outdoor decor ──
  { slug: 'starter-tree', name: 'Focus Tree', category: 'decoration', zone: 'land', coinPrice: 30, unlockLevel: 1, assetKey: 'bld-tree', emoji: '🌳', width: 1, height: 1, hasInterior: false },
  { slug: 'garden-bench', name: 'Garden Bench', category: 'decoration', zone: 'land', coinPrice: 50, unlockLevel: 1, assetKey: 'bld-bench', emoji: '🪑', width: 1, height: 1, hasInterior: false },
  { slug: 'stone-path', name: 'Stone Path', category: 'path', zone: 'land', coinPrice: 20, unlockLevel: 1, assetKey: 'bld-path', emoji: '🧱', width: 1, height: 1, hasInterior: false },
  { slug: 'stone-blocks', name: 'Stone Blocks', category: 'path', zone: 'land', coinPrice: 35, unlockLevel: 2, assetKey: 'bld-stone', emoji: '🪨', width: 1, height: 1, hasInterior: false },
  { slug: 'marble-path', name: 'Marble Path', category: 'path', zone: 'land', coinPrice: 55, unlockLevel: 5, assetKey: 'bld-marble', emoji: '⬜', width: 1, height: 1, hasInterior: false },
  { slug: 'flower-bed', name: 'Flower Bed', category: 'garden', zone: 'land', coinPrice: 40, unlockLevel: 2, assetKey: 'bld-flowers', emoji: '🌸', width: 2, height: 1, hasInterior: false },
  { slug: 'street-lamp', name: 'Street Lamp', category: 'decoration', zone: 'land', coinPrice: 35, unlockLevel: 2, assetKey: 'bld-lamp', emoji: '💡', width: 1, height: 1, hasInterior: false },
  { slug: 'coin-fountain', name: 'Coin Fountain', category: 'decoration', zone: 'land', coinPrice: 80, unlockLevel: 5, assetKey: 'bld-fountain', emoji: '⛲', width: 2, height: 2, hasInterior: false },
  { slug: 'word-library', name: 'Word Library', category: 'landmark', zone: 'land', coinPrice: 200, unlockLevel: 10, assetKey: 'bld-library', emoji: '📚', width: 3, height: 2, hasInterior: true, interiorWidth: 5, interiorHeight: 4 },
  { slug: 'logic-lab', name: 'Logic Lab', category: 'landmark', zone: 'land', coinPrice: 220, unlockLevel: 10, assetKey: 'bld-lab', emoji: '🧪', width: 2, height: 2, hasInterior: true, interiorWidth: 4, interiorHeight: 4 },
  { slug: 'quant-tower', name: 'Quant Tower', category: 'landmark', zone: 'land', coinPrice: 300, unlockLevel: 15, assetKey: 'bld-tower', emoji: '🗼', width: 2, height: 3, hasInterior: false },
  { slug: 'knowledge-hall', name: 'Hall of Knowledge', category: 'trophy', zone: 'land', coinPrice: 500, unlockLevel: 25, assetKey: 'bld-hall', emoji: '🏛️', width: 4, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 4 },
  { slug: 'boss-trophy', name: 'Boss Trophy', category: 'trophy', zone: 'land', coinPrice: 180, unlockLevel: 8, assetKey: 'bld-trophy', emoji: '🏆', width: 1, height: 1, hasInterior: false },
  // ── World decor (same grid — houses, shops, arena pieces, gardens) ──
  { slug: 'arena-ring', name: 'Arena Ring', category: 'arena', zone: 'land', coinPrice: 0, unlockLevel: 1, assetKey: 'arena-ring', emoji: '🏟️', width: 4, height: 3, hasInterior: false },
  { slug: 'arena-banner', name: 'Victory Banner', category: 'arena', zone: 'land', coinPrice: 0, unlockLevel: 1, assetKey: 'arena-banner', emoji: '🚩', width: 1, height: 2, hasInterior: false },
  { slug: 'arena-seats', name: 'Spectator Seats', category: 'arena', zone: 'land', coinPrice: 60, unlockLevel: 3, assetKey: 'arena-seats', emoji: '🪑', width: 2, height: 1, hasInterior: false },
  { slug: 'arena-torch', name: 'Arena Torch', category: 'arena', zone: 'land', coinPrice: 45, unlockLevel: 2, assetKey: 'arena-torch', emoji: '🔥', width: 1, height: 1, hasInterior: false },
  { slug: 'arena-podium', name: 'Champion Podium', category: 'arena', zone: 'land', coinPrice: 120, unlockLevel: 6, assetKey: 'arena-podium', emoji: '🥇', width: 2, height: 2, hasInterior: false },
  { slug: 'arena-gate', name: 'Arena Gate', category: 'arena', zone: 'land', coinPrice: 80, unlockLevel: 4, assetKey: 'arena-gate', emoji: '🚪', width: 2, height: 1, hasInterior: false },
  // ── INTERIOR items (inside houses & shops) ──
  { slug: 'interior-welcome', name: 'Welcome Mat', category: 'floor', zone: 'interior', coinPrice: 0, unlockLevel: 1, assetKey: 'int-welcome', emoji: '🟩', width: 2, height: 1, hasInterior: false },
  { slug: 'interior-bed', name: 'Cozy Bed', category: 'furniture', zone: 'interior', coinPrice: 40, unlockLevel: 1, assetKey: 'int-bed', emoji: '🛏️', width: 2, height: 1, hasInterior: false },
  { slug: 'interior-desk', name: 'Study Desk', category: 'furniture', zone: 'interior', coinPrice: 35, unlockLevel: 1, assetKey: 'int-desk', emoji: '🪑', width: 2, height: 1, hasInterior: false },
  { slug: 'interior-chair', name: 'Chair', category: 'furniture', zone: 'interior', coinPrice: 15, unlockLevel: 1, assetKey: 'int-chair', emoji: '💺', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-rug', name: 'Warm Rug', category: 'floor', zone: 'interior', coinPrice: 25, unlockLevel: 1, assetKey: 'int-rug', emoji: '🟫', width: 2, height: 2, hasInterior: false },
  { slug: 'interior-lamp', name: 'Table Lamp', category: 'light', zone: 'interior', coinPrice: 20, unlockLevel: 1, assetKey: 'int-lamp', emoji: '🪔', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-painting', name: 'Wall Painting', category: 'art', zone: 'interior', coinPrice: 55, unlockLevel: 3, assetKey: 'int-painting', emoji: '🖼️', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-paint-set', name: 'Paint & Brush Set', category: 'art', zone: 'interior', coinPrice: 30, unlockLevel: 2, assetKey: 'int-paint', emoji: '🎨', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-marble-floor', name: 'Marble Floor Tile', category: 'floor', zone: 'interior', coinPrice: 65, unlockLevel: 5, assetKey: 'int-marble', emoji: '◻️', width: 2, height: 2, hasInterior: false },
  { slug: 'interior-bookshelf', name: 'Bookshelf', category: 'furniture', zone: 'interior', coinPrice: 50, unlockLevel: 2, assetKey: 'int-shelf', emoji: '📚', width: 1, height: 2, hasInterior: false },
  { slug: 'interior-plant', name: 'House Plant', category: 'decoration', zone: 'interior', coinPrice: 18, unlockLevel: 1, assetKey: 'int-plant', emoji: '🪴', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-pet-cat', name: 'Cat', category: 'pet', zone: 'interior', coinPrice: 70, unlockLevel: 4, assetKey: 'int-cat', emoji: '🐱', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-pet-dog', name: 'Dog', category: 'pet', zone: 'interior', coinPrice: 70, unlockLevel: 4, assetKey: 'int-dog', emoji: '🐶', width: 1, height: 1, hasInterior: false },
  { slug: 'interior-shop-counter', name: 'Shop Counter', category: 'shop', zone: 'interior', coinPrice: 90, unlockLevel: 8, assetKey: 'int-counter', emoji: '🛒', width: 2, height: 1, hasInterior: false },
  { slug: 'interior-npc-greeter', name: 'Friendly Greeter', category: 'npc', zone: 'interior', coinPrice: 100, unlockLevel: 6, assetKey: 'int-npc', emoji: '🧑‍💼', width: 1, height: 1, hasInterior: false },
];

async function seedBuildings() {
  for (const b of BUILDINGS) {
    await prisma.buildingCatalog.upsert({
      where: { slug: b.slug },
      create: b,
      update: b,
    });
  }
}

async function main() {
  console.log('Seeding reward rules...');
  for (const rule of REWARD_RULES) {
    await prisma.rewardRule.upsert({
      where: { eventType: rule.eventType },
      create: rule,
      update: rule,
    });
  }

  console.log('Seeding skill nodes...');
  for (const node of SKILL_NODES) {
    await prisma.skillNode.upsert({
      where: { subject_slug: { subject: node.subject, slug: node.slug } },
      create: node,
      update: { name: node.name, sortOrder: node.sortOrder },
    });
  }

  console.log('Seeding starter cosmetics...');
  for (const c of [...STARTER_COSMETICS, ...SHOP_COSMETICS]) {
    const existing = await prisma.cosmetic.findFirst({ where: { assetKey: c.assetKey } });
    if (!existing) await prisma.cosmetic.create({ data: c });
    else await prisma.cosmetic.update({ where: { id: existing.id }, data: c });
  }

  console.log('Importing PYQ question bank...');
  await importPyqCorpus();

  console.log('Seeding daily missions (30 days)...');
  await seedDailyMissions();

  console.log('Seeding mock tests...');
  await seedMockTests();

  console.log('Seeding game world (Phase 2)...');
  await seedGameWorld();

  console.log('Seeding building catalog (My World)...');
  await seedBuildings();

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
