const API = process.env.API_URL ?? 'http://localhost:3000/v1';

async function req(path, { method = 'GET', token, body, idempotencyKey } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const hasBody = body !== undefined;
  if (hasBody) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(`${method} ${path} → ${JSON.stringify(json)}`);
  }
  return json.data;
}

async function loginAndOnboard(name) {
  const login = await req('/auth/dev-login', { method: 'POST', body: { displayName: name } });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: name,
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }
  return token;
}

async function main() {
  const token = await loginAndOnboard('Phase2Smoke');
  console.log('✓ login');

  const session = await req('/practice/session', {
    method: 'POST',
    token,
    body: { subject: 'maths', count: 3 },
  });
  const qKind = session.questions[0]?.questionKind;
  if (qKind !== 'demo') throw new Error(`Expected demo questionKind, got ${qKind}`);
  console.log('✓ practice questions labeled', qKind);

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const dbQuestions = await prisma.question.findMany({
    where: { id: { in: session.questions.map((q) => q.id) } },
    select: { id: true, correctAnswer: true },
  });
  const correctMap = new Map(dbQuestions.map((q) => [q.id, q.correctAnswer]));
  await prisma.$disconnect();

  let correct = 0;
  for (const q of session.questions) {
    const ans = await req(`/practice/session/${session.sessionId}/answer`, {
      method: 'POST',
      token,
      body: { questionId: q.id, selectedOption: correctMap.get(q.id) ?? 0 },
    });
    if (ans.isCorrect) correct++;
  }
  console.log('✓ answered', correct, '/', session.questions.length);

  const fin = await req(`/practice/session/${session.sessionId}/submit`, {
    method: 'POST',
    token,
    idempotencyKey: `phase2-${Date.now()}`,
  });
  const hasPerfect = fin.bonusLines.some((l) => l.label === 'Perfect Score!');
  if (!fin.perfectScore || !hasPerfect) {
    throw new Error(`Expected perfect bonus, got ${JSON.stringify(fin.bonusLines)}`);
  }
  console.log('✓ perfect bonus', fin.bonusLines);

  const map = await req('/worlds/map', { token });
  const current = map.worlds.flatMap((w) => w.levels).find((l) => l.status === 'current');
  if (!current) throw new Error('No current level');
  const levelStart = await req(`/levels/${current.id}/start`, { method: 'POST', token });
  const difficulties = levelStart.questions.map((q) => q.difficulty);
  console.log('✓ level start difficulties', difficulties.join(', '));

  console.log('\nPHASE 2 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
