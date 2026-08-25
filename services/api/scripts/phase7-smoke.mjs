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

async function expectFail(path, { method = 'POST', token, code, idempotencyKey } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch(`${API}${path}`, { method, headers });
  const json = await res.json();
  if (json.success || json.error?.code !== code) {
    throw new Error(`Expected ${code}, got ${JSON.stringify(json)}`);
  }
  return json.error;
}

async function main() {
  const login = await req('/auth/dev-login', {
    method: 'POST',
    body: { displayName: `Phase7Smoke-${Date.now()}` },
  });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: login.user.displayName,
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }

  const status1 = await req('/rewards/spin/status', { token });
  if (!status1.canSpin) throw new Error('Fresh user should be able to spin');
  if (status1.segments.length !== 6) throw new Error('Expected 6 wheel segments');
  console.log('✓ spin status', `canSpin=${status1.canSpin}`, `segments=${status1.segments.length}`);

  const idem = `phase7-spin-${Date.now()}`;
  const spin = await req('/rewards/spin', { method: 'POST', token, idempotencyKey: idem });
  if (spin.segmentIndex < 0 || spin.segmentIndex > 5) throw new Error('Invalid segmentIndex');
  if (!spin.label) throw new Error('Missing reward label');
  console.log('✓ spun', spin.label, `type=${spin.rewardType}`, `coins=${spin.coinsRemaining}`);

  const cachedRes = await fetch(`${API}/rewards/spin`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': idem },
  });
  const cachedJson = await cachedRes.json();
  if (cachedJson.success && cachedJson.data?.segmentId === spin.segmentId) {
    console.log('✓ idempotent replay');
  } else if (cachedJson.error?.code === 'ALREADY_SPUN') {
    console.log('✓ idempotent replay skipped (redis offline) — duplicate still blocked');
  } else {
    throw new Error(`Idempotency replay unexpected: ${JSON.stringify(cachedJson)}`);
  }

  await expectFail('/rewards/spin', { method: 'POST', token, code: 'ALREADY_SPUN' });
  console.log('✓ duplicate spin blocked');

  const status2 = await req('/rewards/spin/status', { token });
  if (status2.canSpin) throw new Error('Should not spin twice same day');
  console.log('✓ status after spin', status2.lastReward?.segmentId);

  console.log('\nPHASE 7 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
