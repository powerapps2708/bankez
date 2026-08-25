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

async function main() {
  const login = await req('/auth/dev-login', { method: 'POST', body: { displayName: 'Phase6Smoke' } });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: 'Phase6Smoke',
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }

  const worldBefore = await req('/my-world', { token });
  if (!worldBefore.character) throw new Error('my-world missing character layers');
  console.log('✓ my-world character', worldBefore.character.hairId, worldBefore.character.outfitId);

  let locker = await req('/locker', { token });
  const preferKeys = ['hair-fade', 'outfit-quant', 'face-02', 'face-03'];
  let target = locker.items.find((i) => preferKeys.includes(i.assetKey) && i.owned && !i.equipped);

  if (!target) {
    const buyCandidate = locker.items.find(
      (i) =>
        preferKeys.includes(i.assetKey) &&
        i.purchasable &&
        (i.coinPrice ?? 0) > 0 &&
        locker.coins >= (i.coinPrice ?? 0),
    );
    if (buyCandidate) {
      await req(`/locker/purchase/${buyCandidate.id}`, {
        method: 'POST',
        token,
        idempotencyKey: `phase6-buy-${Date.now()}`,
      });
      locker = await req('/locker', { token });
      target = locker.items.find((i) => i.id === buyCandidate.id);
      console.log('✓ purchased', buyCandidate.assetKey);
    }
  }

  if (!target?.owned) {
    throw new Error('Need coins to purchase hair-fade/outfit-quant for smoke test');
  }

  const equipped = await req(`/locker/equip/${target.id}`, { method: 'POST', token });
  console.log('✓ equipped', target.assetKey);

  const worldAfter = await req('/my-world', { token });
  const layers = worldAfter.character;
  if (!layers) throw new Error('my-world missing character after equip');

  const layerKey =
    target.category === 'hair'
      ? 'hairId'
      : target.category === 'outfit'
        ? 'outfitId'
        : target.category === 'face'
          ? 'faceId'
          : null;

  if (layerKey && layers[layerKey] !== target.assetKey) {
    throw new Error(`${layerKey} mismatch: ${layers[layerKey]} !== ${target.assetKey}`);
  }

  if (layerKey && equipped.equippedLayers[layerKey] !== layers[layerKey]) {
    throw new Error('locker equip and my-world character out of sync');
  }

  console.log('✓ my-world synced', JSON.stringify(layers));
  console.log('\nPHASE 6 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
