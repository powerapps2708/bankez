import { Vec3, type Entity } from 'playcanvas';

type Bubble = {
  el: HTMLDivElement;
  ent: Entity;
  until: number;
  headY: number;
};

const active: Bubble[] = [];
const pool: HTMLDivElement[] = [];
const world = new Vec3();
const screen = new Vec3();
const fwd = new Vec3();
const toNpc = new Vec3();

function layer(): HTMLElement | null {
  return document.getElementById('speech-layer');
}

function takeEl(): HTMLDivElement {
  const hit = pool.pop();
  if (hit) return hit;
  const el = document.createElement('div');
  el.className = 'npc-bubble';
  return el;
}

function releaseEl(el: HTMLDivElement) {
  el.classList.remove('show');
  el.textContent = '';
  el.remove();
  if (pool.length < 12) pool.push(el);
}

/** Small chat bubble anchored above an NPC (not the bottom whisper bar). */
export function npcSay(ent: Entity, text: string, ms = 2800, headY = 2.05) {
  const host = layer();
  if (!host) return;

  // One bubble per entity — replace previous line
  for (let i = active.length - 1; i >= 0; i--) {
    const b = active[i]!;
    if (b.ent !== ent) continue;
    releaseEl(b.el);
    active.splice(i, 1);
  }

  const el = takeEl();
  el.textContent = text;
  host.appendChild(el);
  // force reflow so opacity transition plays
  void el.offsetWidth;
  el.classList.add('show');
  active.push({ el, ent, until: performance.now() + ms, headY });
}

export function updateSpeechBubbles(cameraEnt: Entity) {
  const cam = cameraEnt.camera;
  if (!cam || active.length === 0) return;

  const now = performance.now();
  const canvas = cam.renderTarget
    ? null
    : (document.getElementById('application-canvas') as HTMLCanvasElement | null);
  const h = canvas?.clientHeight ?? window.innerHeight;
  const w = canvas?.clientWidth ?? window.innerWidth;

  cameraEnt.getWorldTransform().getZ(fwd).mulScalar(-1);

  for (let i = active.length - 1; i >= 0; i--) {
    const b = active[i]!;
    if (now > b.until || !b.ent.enabled) {
      releaseEl(b.el);
      active.splice(i, 1);
      continue;
    }
    const p = b.ent.getPosition();
    world.set(p.x, p.y + b.headY, p.z);
    toNpc.sub2(world, cameraEnt.getPosition());
    if (toNpc.dot(fwd) < 0.35) {
      b.el.style.opacity = '0';
      continue;
    }
    cam.worldToScreen(world, screen);
    // PlayCanvas: origin bottom-left
    const x = screen.x;
    const y = h - screen.y;
    if (x < -40 || y < -40 || x > w + 40 || y > h + 40) {
      b.el.style.opacity = '0';
      continue;
    }
    b.el.style.left = `${x}px`;
    b.el.style.top = `${y}px`;
    b.el.style.opacity = '';
  }
}
