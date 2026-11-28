import { PrismaClient } from '@prisma/client';
import {
  generateAllPyqQuestions,
  pyqDraftToDbRow,
  PYQ_TOTAL_QUESTIONS,
} from './pyq-corpus.js';
import { allSkillNodes } from '../src/content/curriculum.js';
import { WORLD_CATALOG } from './world-catalog.js';
import { STARTER_COSMETICS, SHOP_COSMETICS } from './shop-cosmetics.js';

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

const SKILL_NODES = allSkillNodes();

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
  // Rows written before the corpus rewrite carry no templateKey, and rows from
  // before hints became worked solutions carry a single-line hint. Counting
  // alone would let either stale bank survive a reseed, so treat their presence
  // as a signal that the questions need regenerating.
  const stale = await prisma.question.count({
    where: {
      examBody: { not: null },
      OR: [{ templateKey: null }, { hint: null }, { NOT: { hint: { contains: '\n' } } }],
    },
  });
  // Reworded explanations or hints leave the bank structurally valid, so the
  // staleness checks above cannot see them. This flag forces the rebuild.
  const forced = process.env.FORCE_PYQ_RESEED === '1';
  if (existingPyq >= PYQ_TOTAL_QUESTIONS && stale === 0 && !forced) {
    console.log(`PYQ bank already seeded (${existingPyq} rows), skipping import.`);
    return existingPyq;
  }
  if (stale > 0) {
    console.log(`Found ${stale} questions from the previous generator — regenerating the bank.`);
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
    // SQLite has no skipDuplicates; the generator already de-duplicates on the
    // same contentHash the column is unique on, so the batch is safe as-is.
    const result = await prisma.question.createMany({ data: batch });
    imported += result.count;
  }

  console.log(`PYQ import complete: ${imported} new rows (${await prisma.question.count()} total in DB)`);
  return imported;
}

async function seedDailyMissions() {
  const all = await prisma.question.findMany({
    where: { isActive: true, status: 'validated' },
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
  { title: 'Full Mock #1', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Full Mock #2', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Full Mock #3', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Full Mock #4', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Full Mock #5', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Clerk-style Full Mock #1', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Clerk-style Full Mock #2', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Clerk-style Full Mock #3', examType: 'Full', total: 100, duration: 60, sections: { maths: 35, english: 30, reasoning: 35 } },
  { title: 'Phase I Full Mock #1', examType: 'Full', total: 80, duration: 45, sections: { maths: 30, english: 25, reasoning: 25 } },
  { title: 'Phase I Full Mock #2', examType: 'Full', total: 80, duration: 45, sections: { maths: 30, english: 25, reasoning: 25 } },
  { title: 'Maths Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 30, sections: { maths: 40 } },
  { title: 'English Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 25, sections: { english: 40 } },
  { title: 'Reasoning Sectional — 40 Q', examType: 'Sectional', total: 40, duration: 30, sections: { reasoning: 40 } },
  { title: 'Maths Speed Drill — 20 Q', examType: 'Drill', total: 20, duration: 15, sections: { maths: 20 } },
  { title: 'English Speed Drill — 20 Q', examType: 'Drill', total: 20, duration: 12, sections: { english: 20 } },
  { title: 'Reasoning Speed Drill — 20 Q', examType: 'Drill', total: 20, duration: 15, sections: { reasoning: 20 } },
  { title: 'Mixed Mini Mock — 30 Q', examType: 'Mini', total: 30, duration: 25, sections: { maths: 10, english: 10, reasoning: 10 } },
  { title: 'Mixed Mini Mock #2 — 30 Q', examType: 'Mini', total: 30, duration: 25, sections: { maths: 10, english: 10, reasoning: 10 } },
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
    let test = await prisma.mockTest.findFirst({ where: { title: def.title } });
    if (!test) {
      test = await prisma.mockTest.create({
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
    } else {
      await prisma.mockTest.update({
        where: { id: test.id },
        data: {
          examType: def.examType,
          durationMinutes: def.duration,
          totalQuestions: def.total,
          isExamMode: true,
          isActive: true,
          sections: def.sections,
        },
      });
    }

    await prisma.mockTestQuestion.deleteMany({ where: { mockTestId: test.id } });

    const questionIds: string[] = [];
    for (const [subject, count] of Object.entries(def.sections)) {
      const pool = bySubject[subject as keyof typeof bySubject] ?? [];
      let picks = takeUnique(pool, count);
      if (picks.length < count) {
        // Other mocks already claimed the unused rows. Reuse across tests,
        // but never twice inside the same paper (the join table is unique).
        for (const id of pool) {
          if (picks.includes(id)) continue;
          picks.push(id);
          if (picks.length >= count) break;
        }
      }
      questionIds.push(...picks);
    }

    for (let i = 0; i < questionIds.length; i++) {
      await prisma.mockTestQuestion.create({
        data: { mockTestId: test.id, questionId: questionIds[i], sortOrder: i + 1 },
      });
    }

    if (questionIds.length < def.total) {
      console.warn(`Mock "${def.title}" only attached ${questionIds.length}/${def.total} questions`);
    }
  }

  // Hide legacy banking-branded papers; generic Full/Clerk/Phase titles replace them.
  await prisma.mockTest.updateMany({
    where: {
      OR: [
        { title: { contains: 'IBPS' } },
        { title: { contains: 'SBI' } },
        { title: { contains: 'RBI' } },
        { title: { startsWith: 'Quant Sectional' } },
        { title: { startsWith: 'Quant Speed' } },
      ],
    },
    data: { isActive: false },
  });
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
  { slug: 'banking-district', name: 'Master District', sortOrder: 6, unlockPlayerLevel: 10, themeAssetKey: 'world-banking', levels: [
    { n: 1, title: 'Mixed Mock I', type: 'normal', mode: 'standard', subject: 'maths', count: 6, min: 4, coins: 50, xp: 65 },
    { n: 2, title: 'Mixed Mock II', type: 'normal', mode: 'standard', subject: 'english', count: 6, min: 4, coins: 55, xp: 70 },
  ]},
  { slug: 'master-vault', name: 'Master Vault', sortOrder: 7, unlockPlayerLevel: 12, themeAssetKey: 'world-vault', levels: [
    { n: 1, title: 'Hard Mode', type: 'challenge', mode: 'survival', subject: 'maths', topic: 'probability', count: 8, min: 5, coins: 80, xp: 100 },
    { n: 2, title: 'Golden Vault', type: 'treasure', mode: 'treasure-hunt', subject: 'maths', topic: 'probability', count: 6, min: 5, coins: 120, xp: 150 },
  ]},
  { slug: 'bank-tower', name: 'Rank Tower', sortOrder: 8, unlockPlayerLevel: 15, themeAssetKey: 'world-tower', levels: [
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

const BUILDINGS = WORLD_CATALOG;

async function seedBuildings() {
  for (const b of BUILDINGS) {
    await prisma.buildingCatalog.upsert({
      where: { slug: b.slug },
      create: b,
      update: b,
    });
  }
}

async function importPilotPercentageBatch() {
  const { readFileSync, existsSync } = await import('node:fs');
  const { resolve, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { computeContentHash } = await import('../src/lib/question.service.js');
  const { normalizeQuestionText } = await import('../src/content/dedupe.js');

  const path = resolve(dirname(fileURLToPath(import.meta.url)), 'pilot-percentage-easy-20.json');
  if (!existsSync(path)) {
    console.log('No pilot JSON found — skip');
    return;
  }

  const existing = await prisma.question.count({
    where: {
      topic: 'percentages',
      difficulty: 'easy',
      sourceType: 'original_generated',
      status: 'validated',
    },
  });
  if (existing >= 20) {
    console.log(`Pilot already present (${existing} original percentage easy questions)`);
    return;
  }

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
      tags?: string[];
    }>;
  };

  let imported = 0;
  for (const q of questions) {
    const contentHash = computeContentHash(q.questionText, q.options);
    try {
      await prisma.question.create({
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
        },
      });
      imported++;
    } catch {
      /* duplicate hash */
    }
  }
  console.log(`Pilot import: ${imported} new Percentage Easy questions`);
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

  if (process.env.SKIP_PYQ_IMPORT === '1') {
    console.log('Skipping PYQ generator import (SKIP_PYQ_IMPORT=1) — using existing bank rows.');
  } else {
    console.log('Importing PYQ question bank...');
    await importPyqCorpus();
  }

  console.log('Promoting existing active questions to validated status...');
  await prisma.question.updateMany({
    where: { isActive: true, status: 'draft' },
    data: {
      status: 'validated',
      sourceType: 'template_corpus',
      sourceReference: 'WonderRank template corpus',
    },
  });

  console.log('Importing Percentage Easy pilot batch if missing...');
  await importPilotPercentageBatch();

  console.log('Seeding daily missions (30 days)...');
  await seedDailyMissions();

  console.log('Seeding mock tests...');
  await seedMockTests();

  console.log('Seeding game world (Phase 2)...');
  await seedGameWorld();

  console.log('Seeding building catalog (My World)...');
  await seedBuildings();

  await printQuestionCoverage();

  console.log('Seed complete.');
}

async function printQuestionCoverage() {
  const skillNodes = await prisma.skillNode.findMany({ orderBy: [{ subject: 'asc' }, { sortOrder: 'asc' }] });
  const counts = await prisma.question.groupBy({
    by: ['subject', 'topic'],
    where: { isActive: true },
    _count: { id: true },
  });
  const countMap = new Map(counts.map((c) => [`${c.subject}:${c.topic}`, c._count.id]));
  const emptyTopics: string[] = [];
  for (const node of skillNodes) {
    const n = countMap.get(`${node.subject}:${node.slug}`) ?? 0;
    if (n === 0) emptyTopics.push(`${node.subject}/${node.slug}`);
  }
  if (emptyTopics.length > 0) {
    console.warn(`Empty practice topics: ${emptyTopics.join(', ')}`);
  } else {
    console.log(`Practice coverage: ${skillNodes.length} topics, all have questions.`);
  }

  const mocks = await prisma.mockTest.findMany({
    where: { isActive: true },
    include: { _count: { select: { questions: true } } },
  });
  for (const mock of mocks) {
    if (mock._count.questions === 0) {
      console.warn(`Empty mock test: ${mock.title}`);
    }
  }
  console.log(
    `Mock tests: ${mocks.length} papers, ${mocks.reduce((s, m) => s + m._count.questions, 0)} attached questions.`,
  );

  const today = istToday();
  const mission = await prisma.dailyMission.findFirst({
    where: { scheduledDate: today },
    include: { _count: { select: { questions: true } } },
  });
  console.log(
    mission
      ? `Today's mission has ${mission._count.questions} questions.`
      : 'Today has no daily mission row.',
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
