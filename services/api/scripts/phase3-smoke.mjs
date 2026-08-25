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

async function expectFail(path, { method = 'POST', token, body, code }) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (json.success || json.error?.code !== code) {
    throw new Error(`Expected ${code}, got ${JSON.stringify(json)}`);
  }
  return json.error;
}

async function main() {
  const login = await req('/auth/dev-login', { method: 'POST', body: { displayName: 'Phase3Smoke' } });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: 'Phase3Smoke',
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }

  const world = await req('/my-world', { token });
  if (!world.land?.label) throw new Error('Missing land.label');
  if (!world.catalog?.length) throw new Error('Missing catalog');
  console.log('✓ my-world', world.land.label, `catalog=${world.catalog.length}`);

  const sample = world.catalog.find((c) => c.placementTags?.length);
  if (!sample?.placementTags?.length) throw new Error('Missing placementTags');
  const tent = world.catalog.find((c) => c.slug === 'starter-tent');
  if (!tent?.isProtected) throw new Error('starter-tent should be isProtected');
  console.log('✓ catalog tags', sample.placementTags.join(', '), '· tent protected');

  const expensive = world.catalog
    .filter((c) => c.coinPrice > world.coins && c.unlocked && !c.isProtected)
    .sort((a, b) => a.coinPrice - b.coinPrice)[0];
  if (expensive) {
    const err = await expectFail('/my-world/place', {
      token,
      body: { buildingId: expensive.id, zone: 'land', gridX: 0, gridY: 0 },
      code: 'INSUFFICIENT_COINS',
    });
    if (!err.details?.shortfall) throw new Error('Missing shortfall in INSUFFICIENT_COINS');
    console.log('✓ insufficient coins blocked', expensive.name, `shortfall=${err.details.shortfall}`);
  }

  if (tent) {
    await expectFail('/my-world/place', {
      token,
      body: { buildingId: tent.id, zone: 'land', gridX: 1, gridY: 1 },
      code: 'STARTER_EXISTS',
    });
    console.log('✓ duplicate starter tent blocked');
  }

  const affordable = world.catalog.find(
    (c) => c.coinPrice > 0 && c.coinPrice <= world.coins && c.unlocked && !c.isProtected,
  );
  if (affordable) {
    const placed = await req('/my-world/place', {
      method: 'POST',
      token,
      idempotencyKey: `phase3-${Date.now()}`,
      body: { buildingId: affordable.id, zone: 'land', gridX: 6, gridY: 6 },
    });
    console.log('✓ placed', affordable.name, `coins=${placed.coinsRemaining}`);
  }

  console.log('\nPHASE 3 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
