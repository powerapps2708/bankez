const API = process.env.API_URL ?? 'http://localhost:3000/v1';

async function req(path, { method = 'GET', token, body, idempotencyKey } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(`${method} ${path} → ${JSON.stringify(json)}`);
  }
  return json.data;
}

async function main() {
  const login = await req('/auth/dev-login', {
    method: 'POST',
    body: { displayName: 'Phase1Smoke' },
  });
  const token = login.accessToken;
  console.log('✓ login', login.user.id);

  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: 'Phase1Smoke',
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
    console.log('✓ onboarding');
  }

  const session = await req('/practice/session', {
    method: 'POST',
    token,
    body: { subject: 'maths', count: 3 },
  });
  console.log('✓ practice session', session.sessionId, `(${session.questions.length} Q)`);

  const q1 = session.questions[0];
  const ans = await req(`/practice/session/${session.sessionId}/answer`, {
    method: 'POST',
    token,
    body: { questionId: q1.id, selectedOption: 0 },
  });
  console.log('✓ answer', ans.isCorrect ? 'correct' : 'wrong', `coins=${ans.coinsEarned}`);

  const world = await req('/my-world', { token });
  console.log('✓ my-world', `coins=${world.coins}`, `catalog=${world.catalog.length}`, `placements=${world.landPlacements.length}`);

  const tree = world.catalog.find((b) => b.slug === 'starter-tree');
  if (tree && world.coins >= tree.coinPrice) {
    const placed = await req('/my-world/place', {
      method: 'POST',
      token,
      idempotencyKey: `phase1-smoke-${Date.now()}`,
      body: { buildingId: tree.id, zone: 'land', gridX: 5, gridY: 5 },
    });
    console.log('✓ place starter-tree', `coins=${placed.coinsRemaining}`);
  } else {
    console.log('· skip place (insufficient coins or no tree in catalog)');
  }

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const [questions, buildings] = await Promise.all([
    prisma.question.count(),
    prisma.buildingCatalog.count(),
  ]);
  await prisma.$disconnect();
  console.log('✓ db counts', { questions, buildings });

  console.log('\nPHASE 1 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
