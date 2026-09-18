import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { getPlayerSummary } from '../../services/economy.service.js';
import { getSkillsToLevelUp } from '../../services/mastery.service.js';
import { ensureTodayDailyMission } from '../../lib/question.service.js';

function istDateString(d = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function questProgress(progress: unknown): { current: number; total: number } {
  const p = progress as { answered?: number; total?: number };
  return { current: p.answered ?? 0, total: p.total ?? 5 };
}

export const homeRoutes: FastifyPluginAsync = async (app) => {
  app.get('/home', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const userId = auth.sub;
    await ensureTodayDailyMission(prisma);
    const today = new Date(istDateString());
    const todayStart = new Date(`${istDateString()}T00:00:00+05:30`);

    const [player, user, mission, activeQuest, skillsToLevelUp, weaknessQuests, sessionsToday] = await Promise.all([
      getPlayerSummary(prisma, userId),
      prisma.user.findUnique({ where: { id: userId }, include: { character: true } }),
      prisma.dailyMission.findFirst({
        where: { scheduledDate: today, isPublished: true },
        include: { attempts: { where: { userId }, take: 1 } },
      }),
      prisma.userQuest.findFirst({
        where: {
          userId,
          status: { in: ['discovered', 'in_progress'] },
          type: { not: 'daily' },
        },
        orderBy: { createdAt: 'desc' },
      }),
      getSkillsToLevelUp(prisma, userId, 1),
      prisma.userQuest.findMany({
        where: {
          userId,
          type: 'weakness',
          status: { in: ['discovered', 'in_progress'] },
        },
      }),
      prisma.gameSession.findMany({
        where: { userId, startedAt: { gte: todayStart } },
        select: { answers: true, xpEarned: true },
      }),
    ]);

    let questionsToday = 0;
    let correctToday = 0;
    for (const session of sessionsToday) {
      const state = session.answers as { responses?: Array<{ isCorrect: boolean }> } | null;
      if (state?.responses) {
        questionsToday += state.responses.length;
        correctToday += state.responses.filter((r) => r.isCorrect).length;
      }
    }

    const missionAttempt = mission?.attempts[0];
    const missionRewards = (mission?.rewards ?? { coins: 100, xp: 120 }) as {
      coins: number;
      xp: number;
    };

    const dailyMission = mission
      ? {
          id: mission.id,
          title: mission.title,
          progress: missionAttempt ? mission.questionCount : 0,
          total: mission.questionCount,
          completed: Boolean(missionAttempt),
          rewards: missionRewards,
        }
      : {
          id: 'none',
          title: 'NO MISSION TODAY',
          progress: 0,
          total: 0,
          completed: true,
          rewards: { coins: 0, xp: 0 },
        };

    let activeQuestPayload = null;
    if (activeQuest) {
      const prog = questProgress(activeQuest.progress);
      activeQuestPayload = {
        id: activeQuest.id,
        type: activeQuest.type,
        title: activeQuest.title,
        progress: prog.current,
        total: prog.total,
        rewards: { coins: 50, xp: 100 },
      };
    }

    const questByTopic = new Map(weaknessQuests.map((q) => [q.topicSlug, q.id]));

    const skillPrompt = skillsToLevelUp.map((s) => ({
      topic: s.topic,
      name: s.name,
      subject: s.subject,
      mastery: s.mastery,
      masteryTarget: s.masteryTarget,
      correctAnswersToMastery: s.correctAnswersToMastery,
      questId: questByTopic.get(s.topic),
    }));

    return reply.send({
      success: true,
      data: {
        player,
        character: {
          equippedLayers: {
            faceId: (user?.character?.faceConfig as { faceId?: string } | undefined)?.faceId ?? 'face-01',
            hairId: user?.character?.hairId ?? 'hair-01',
            outfitId: user?.character?.outfitId ?? 'outfit-starter',
          },
        },
        dailyMission,
        activeQuest: dailyMission.completed ? activeQuestPayload : null,
        skillsToLevelUp: skillPrompt,
        stats: {
          questionsToday,
          accuracy: questionsToday > 0 ? Math.round((correctToday / questionsToday) * 100) : 0,
        },
      },
    });
  });
};
