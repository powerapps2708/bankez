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
  const login = await req('/auth/dev-login', { method: 'POST', body: { displayName: 'Phase4Smoke' } });
  const token = login.accessToken;
  if (!login.user.onboardingComplete) {
    await req('/auth/onboarding', {
      method: 'POST',
      token,
      body: {
        displayName: 'Phase4Smoke',
        character: { faceId: 'face-01', hairId: 'hair-01', outfitId: 'outfit-starter' },
        targetExam: 'IBPS PO',
        focusSubjects: ['maths', 'english', 'reasoning'],
      },
    });
  }

  const world = await req('/my-world', { token });
  const gridW = world.land.gridWidth;
  const gridH = world.land.gridHeight;
  console.log('✓ my-world loaded', `grid=${gridW}x${gridH}`);

  const affordable = world.catalog.find(
    (c) =>
      c.coinPrice >= 0 &&
      c.unlocked &&
      !c.isProtected &&
      c.slug !== 'starter-tent' &&
      c.width === 1 &&
      c.height === 1,
  );
  if (!affordable) throw new Error('No 1x1 placeable catalog item');

  function findEmptySpot(placements, width, height, excludePlacementId, skipXY) {
    for (let y = 0; y <= gridH - height; y += 1) {
      for (let x = 0; x <= gridW - width; x += 1) {
        if (skipXY && skipXY.x === x && skipXY.y === y) continue;
        const blocked = placements.some((p) => {
          if (excludePlacementId && p.id === excludePlacementId) return false;
          const pw = p.building.width;
          const ph = p.building.height;
          return !(x + width <= p.gridX || p.gridX + pw <= x || y + height <= p.gridY || p.gridY + ph <= y);
        });
        if (!blocked) return { x, y };
      }
    }
    return null;
  }

  const spot = findEmptySpot(world.landPlacements, affordable.width, affordable.height);
  if (!spot) throw new Error('No empty grid cell for test placement');

  const placed = await req('/my-world/place', {
    method: 'POST',
    token,
    idempotencyKey: `phase4-place-${Date.now()}`,
    body: {
      buildingId: affordable.id,
      zone: 'land',
      gridX: spot.x,
      gridY: spot.y,
      rotation: 1,
    },
  });
  const placementId = placed.placement.id;
  console.log('✓ placed with rotation', affordable.name, `at (${spot.x},${spot.y}) rot=${placed.placement.rotation}`);

  const refreshed = await req('/my-world', { token });
  const moveSpot = findEmptySpot(
    refreshed.landPlacements,
    affordable.width,
    affordable.height,
    placementId,
    spot,
  );
  if (!moveSpot) {
    await req(`/my-world/placements/${placementId}`, { method: 'DELETE', token });
    throw new Error('No second empty cell for move test');
  }
  const moved = await req(`/my-world/placements/${placementId}`, {
    method: 'PATCH',
    token,
    body: { gridX: moveSpot.x, gridY: moveSpot.y, rotation: 2 },
  });
  if (moved.placement.gridX !== moveSpot.x || moved.placement.gridY !== moveSpot.y) {
    throw new Error('Move did not update coordinates');
  }
  console.log('✓ moved placement', `→ (${moveSpot.x},${moveSpot.y}) rot=${moved.placement.rotation}`);

  await expectFail(`/my-world/placements/${placementId}`, {
    method: 'PATCH',
    token,
    body: { gridX: gridW + 5, gridY: 0 },
    code: 'OUT_OF_BOUNDS',
  });
  console.log('✓ out-of-bounds move blocked');

  const tent = world.landPlacements.find((p) => p.building?.slug === 'starter-tent');
  if (tent) {
    await expectFail(`/my-world/placements/${tent.id}`, {
      method: 'PATCH',
      token,
      body: { gridX: 0, gridY: 0 },
      code: 'PROTECTED',
    });
    console.log('✓ starter tent move blocked');
  }

  await req(`/my-world/placements/${placementId}`, { method: 'DELETE', token });
  console.log('✓ cleaned up test placement');

  console.log('\nPHASE 4 SMOKE TEST PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
