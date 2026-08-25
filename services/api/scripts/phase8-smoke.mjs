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

async function expectFail(path, { method = 'POST', token, code } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { method, headers });
  const json = await res.json();
  if (json.success || json.error?.code !== code) {
    throw new Error(`Expected ${code}, got ${JSON.stringify(json)}`);
  }
}

/** Full weekend MVP loop — auth → practice → economy → world → locker → spin */
async function main() {
  const tag = `Phase8-${Date.now()}`;
  const login = await req('/auth/dev-login', { method: 'POST', body: { displayName: tag } });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: tag,
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }
  console.log('✓ auth + onboarding');

  const home1 = await req('/home', { token });
  const coinsBefore = home1.player.coins;
  console.log('✓ home', `coins=${coinsBefore}`);

  const session = await req('/practice/session', {
    method: 'POST',
    token,
    body: { subject: 'maths', count: 3 },
  });
  let correct = 0;
  for (const q of session.questions) {
    const ans = await req(`/practice/session/${session.sessionId}/answer`, {
      method: 'POST',
      token,
      body: { questionId: q.id, selectedOption: 0 },
    });
    if (ans.isCorrect) correct += 1;
  }
  const fin = await req(`/practice/session/${session.sessionId}/submit`, {
    method: 'POST',
    token,
    idempotencyKey: `p8-submit-${Date.now()}`,
  });
  console.log('✓ practice', `${fin.correct}/${fin.answered}`, `+${fin.coinsEarned} coins`);

  const home2 = await req('/home', { token });
  if (home2.player.coins < coinsBefore) throw new Error('Coins should not decrease after practice');
  console.log('✓ coins increased', home2.player.coins);

  const world = await req('/my-world', { token });
  if (!world.land?.label || !world.character) throw new Error('my-world incomplete');
  console.log('✓ my-world', world.land.label);

  const locker = await req('/locker', { token });
  if (!locker.equippedLayers?.hairId) throw new Error('locker missing layers');
  console.log('✓ locker');

  const spinStatus = await req('/rewards/spin/status', { token });
  if (spinStatus.segments.length !== 6) throw new Error('spin segments missing');
  if (spinStatus.canSpin) {
    await req('/rewards/spin', { method: 'POST', token, idempotencyKey: `p8-spin-${Date.now()}` });
    console.log('✓ daily spin');
    await expectFail('/rewards/spin', { method: 'POST', token, code: 'ALREADY_SPUN' });
    console.log('✓ spin once per day');
  } else {
    console.log('✓ spin already used today (ok)');
  }

  console.log('\nPHASE 8 FULL-LOOP SMOKE PASSED');
  console.log('Android: run `npm run mobile:android` and verify R3F My World on device/emulator.');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
