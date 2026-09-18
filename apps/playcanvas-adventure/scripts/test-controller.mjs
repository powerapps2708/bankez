/**
 * Headless CDP smoke test: camera-relative move, orbit, sprint, jump.
 * Usage: node scripts/test-controller.mjs
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = process.env.BELLWATER_URL || 'http://127.0.0.1:5177/?autotest=1';
const PORT = 9300 + Math.floor(Math.random() * 200);
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-chrome-'));

const chrome =
  process.env.CHROME_PATH ||
  ['/opt/google/chrome/chrome', '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) =>
    fs.existsSync(p),
  );

if (!chrome) {
  console.error('No Chrome binary found');
  process.exit(1);
}

const chromeProc = spawn(
  chrome,
  [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userData}`,
    '--headless=new',
    '--disable-gpu',
    '--use-angle=swiftshader',
    '--use-gl=angle',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,720',
    URL,
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);

function cleanup() {
  try {
    chromeProc.kill('SIGKILL');
  } catch {
    /* ignore */
  }
  try {
    fs.rmSync(userData, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}
process.on('exit', cleanup);

async function waitForDebugger(ms = 20000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.url.includes('5177'));
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error('Chrome debugger page not ready');
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    const p = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.ws.send(JSON.stringify({ id, method, params }));
    return p;
  }

  async evaluate(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.text || 'evaluate failed');
    }
    return r.result?.value;
  }

  close() {
    this.ws.close();
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  const page = await waitForDebugger();
  const cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  // Keep PlayCanvas ticking in headless (visibilitychange pauses the app)
  await cdp.evaluate(`(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);

  // Wait for game boot (asset load can take a bit on SwiftShader)
  let pose = null;
  for (let i = 0; i < 120; i++) {
    pose = await cdp.evaluate(`window.__bellwaterDebug?.getPose?.() ?? null`);
    if (pose) break;
    await sleep(250);
  }
  assert(pose, 'Game did not expose __bellwaterDebug');
  console.log('boot pose', pose);
  await cdp.evaluate(`(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.__bellwaterDebug?.app?.start?.();
  })()`);
  await sleep(300);

  const animInfo = await cdp.evaluate(`(() => {
    const p = window.__bellwaterDebug?.player;
    return {
      animReady: !!p?.animReady || undefined,
      loco: p?.loco,
      hasAnim: !!p?.meshRoot?.anim,
      states: p?.meshRoot?.anim?.baseLayer ? 'hasLayer' : 'noLayer',
    };
  })()`);
  console.log('anim', animInfo);

  // Prefer virtual stick (reliable) + manual tick pump (headless rAF is starved)
  async function holdMove(moveX, moveZ, ms, { sprint = false, walk = false } = {}) {
    await cdp.evaluate(`(() => {
      const input = window.__bellwaterInput;
      input.setVirtualMove(${moveX}, ${moveZ});
      input.setVirtualSprint(${sprint});
      if (${walk}) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ControlLeft', bubbles: true }));
      }
    })()`);
    const frames = Math.max(24, Math.ceil(ms / 16));
    // Chunk updates so a single CDP evaluate cannot hang the session
    const chunk = 12;
    for (let left = frames; left > 0; left -= chunk) {
      const n = Math.min(chunk, left);
      await cdp.evaluate(`(() => {
        const app = window.__bellwaterDebug.app;
        for (let i = 0; i < ${n}; i++) app.fire('update', 1 / 60);
      })()`);
    }
    await cdp.evaluate(`(() => {
      const input = window.__bellwaterInput;
      input.setVirtualMove(0, 0);
      input.setVirtualSprint(false);
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ControlLeft', bubbles: true }));
    })()`);
    await sleep(50);
  }

  async function holdKeys(codes, ms) {
    await cdp.evaluate(`(() => {
      const codes = ${JSON.stringify(codes)};
      for (const c of codes) window.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true }));
    })()`);
    await sleep(ms);
    await cdp.evaluate(`(() => {
      const codes = ${JSON.stringify(codes)};
      for (const c of codes) window.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true }));
    })()`);
    await sleep(80);
  }

  async function setYaw(yaw) {
    await cdp.evaluate(`(() => { window.__bellwaterDebug.camera.yaw = ${yaw}; })()`);
    await sleep(100);
  }

  const start = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);

  // 1) W with yaw=0 should move toward -Z (north into village)
  await setYaw(0);
  await holdMove(0, -1, 900);
  const afterW0 = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const dz0 = afterW0.z - start.z;
  const dx0 = afterW0.x - start.x;
  console.log('W@yaw0 delta', { dx0, dz0, speed: afterW0.speed });
  assert(dz0 < -0.8, `Expected −Z move on W@yaw0, got dz=${dz0}`);
  assert(Math.abs(dx0) < Math.abs(dz0) * 0.6, `W@yaw0 should be mostly Z, dx=${dx0} dz=${dz0}`);

  // 2) Orbit 90° then W should move toward −X
  await setYaw(Math.PI / 2);
  const before90 = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  await holdMove(0, -1, 900);
  const after90 = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const dx90 = after90.x - before90.x;
  const dz90 = after90.z - before90.z;
  console.log('W@yaw90 delta', { dx90, dz90 });
  assert(dx90 < -0.8, `Expected −X move on W@yaw90, got dx=${dx90}`);
  assert(Math.abs(dz90) < Math.abs(dx90) * 0.6, `W@yaw90 should be mostly X`);

  // 3) Orbit 180° — W should move +Z
  await setYaw(Math.PI);
  const before180 = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  await holdMove(0, -1, 900);
  const after180 = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const dz180 = after180.z - before180.z;
  console.log('W@yaw180 delta', { dx: after180.x - before180.x, dz180 });
  assert(dz180 > 0.8, `Expected +Z move on W@yaw180, got dz=${dz180}`);

  // 4) Strafe A at yaw=0 should move −X (camera-left)
  await setYaw(0);
  const beforeA = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  await holdMove(-1, 0, 900);
  const afterA = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const dxA = afterA.x - beforeA.x;
  console.log('A@yaw0 delta', { dxA, dz: afterA.z - beforeA.z });
  assert(dxA < -0.8, `Expected −X on A@yaw0, got dx=${dxA}`);

  // 5) Sprint faster than run
  await setYaw(0);
  const beforeRun = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  await holdMove(0, -1, 600);
  const afterRun = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const runDist = Math.hypot(afterRun.x - beforeRun.x, afterRun.z - beforeRun.z);
  const beforeSprint = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  await holdMove(0, -1, 600, { sprint: true });
  const afterSprint = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const sprintDist = Math.hypot(afterSprint.x - beforeSprint.x, afterSprint.z - beforeSprint.z);
  console.log('run vs sprint', { runDist, sprintDist });
  assert(sprintDist > runDist * 1.1, `Sprint should outpace run (${sprintDist} vs ${runDist})`);

  // 6) Jump leaves ground briefly
  await cdp.evaluate(`(() => {
    window.__bellwaterInput.queueVirtualJump();
    const app = window.__bellwaterDebug.app;
    for (let i = 0; i < 8; i++) app.fire('update', 1 / 60);
  })()`);
  const midJump = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  console.log('jump', midJump);
  assert(midJump.y > 0.15 || !midJump.grounded, `Expected airborne after jump, y=${midJump.y}`);
  for (let i = 0; i < 4; i++) {
    await cdp.evaluate(`(() => {
      const app = window.__bellwaterDebug.app;
      for (let j = 0; j < 10; j++) app.fire('update', 1 / 60);
    })()`);
  }

  // 7) Facing turns toward move dir (after moving −X, facing near 270°)
  await setYaw(Math.PI / 2);
  await holdMove(0, -1, 1000);
  const faced = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  const facingDeg = ((faced.facing * 180) / Math.PI + 360) % 360;
  console.log('facing after −X walk', facingDeg);
  const near270 = Math.abs(((facingDeg - 270 + 540) % 360) - 180) < 35;
  assert(near270, `Facing should be ~270° after −X move, got ${facingDeg}`);

  // 8) Bounds sanity near house
  await cdp.evaluate(`(() => {
    window.__bellwaterDebug.player.entity.setPosition(7, 0, 5);
  })()`);
  await setYaw(0);
  await holdMove(1, 0, 900);
  const blocked = await cdp.evaluate(`window.__bellwaterDebug.getPose()`);
  console.log('near house', blocked);
  assert(Math.abs(blocked.x) < 80 && Math.abs(blocked.z) < 100, 'Player escaped bounds');

  console.log('\nPASS: camera-relative movement, turn, sprint, jump checks OK');
  cdp.close();
  cleanup();
  process.exit(0);
}

main().catch((err) => {
  console.error('\nFAIL:', err);
  cleanup();
  process.exit(1);
});
