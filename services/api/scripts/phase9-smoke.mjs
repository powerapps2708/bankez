const API = process.env.API_URL ?? 'http://localhost:3000/v1';

async function req(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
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

async function expectFail(path, { method = 'GET', token, body, code } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const hasBody = body !== undefined;
  if (hasBody) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (json.success || json.error?.code !== code) {
    throw new Error(`Expected ${code}, got ${JSON.stringify(json)}`);
  }
}

/** Post-MVP Phase 9 — friends API + visit gating */
async function main() {
  const tag = `Phase9-${Date.now()}`;
  const a = await req('/auth/dev-login', { method: 'POST', body: { displayName: `${tag}-A` } });
  const b = await req('/auth/dev-login', { method: 'POST', body: { displayName: `${tag}-B` } });
  const tokenA = a.accessToken;
  const tokenB = b.accessToken;
  const idA = a.user.id;
  const idB = b.user.id;

  console.log('✓ two users');

  const emptyA = await req('/friends', { token: tokenA });
  if (emptyA.friends.length !== 0) throw new Error('Expected empty friends list');
  console.log('✓ empty friends list');

  await req('/friends/request', { method: 'POST', token: tokenA, body: { friendId: idB } });
  console.log('✓ friend request sent');

  const pendingB = await req('/friends', { token: tokenB });
  const incoming = pendingB.friends.find((f) => f.userId === idA);
  if (!incoming || incoming.status !== 'pending_incoming') {
    throw new Error('Expected pending incoming for B');
  }
  console.log('✓ pending incoming visible');

  await req(`/friends/${incoming.friendshipId}/accept`, { method: 'POST', token: tokenB });
  console.log('✓ request accepted');

  const acceptedA = await req('/friends', { token: tokenA });
  const friend = acceptedA.friends.find((f) => f.userId === idB);
  if (!friend || friend.status !== 'accepted') throw new Error('Expected accepted friend');
  console.log('✓ friends list shows accepted');

  await req(`/my-world/visit/${idB}`, { token: tokenA });
  console.log('✓ visit friend world');

  await expectFail('/friends/request', {
    method: 'POST',
    token: tokenA,
    body: { friendId: idA },
    code: 'SELF_FRIEND',
  });
  console.log('✓ cannot friend self');

  await req(`/friends/${friend.friendshipId}`, { method: 'DELETE', token: tokenA });
  console.log('✓ remove friend');

  console.log('\nPHASE 9 FRIENDS SMOKE PASSED');
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message ?? err);
  process.exit(1);
});
