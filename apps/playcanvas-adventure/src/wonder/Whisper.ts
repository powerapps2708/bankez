let hideTimer = 0;
let tipTimer = 0;
let objectiveTimer = 0;
let lastObjective = '';
const displayed = { wood: 0, stone: 0, flowers: 0, coins: 0, land: 0 };
let tickRaf = 0;
/** Resource bag is hidden until the player opens it. */
let hudVisible = false;
let hudBound = false;
let lastProgress: {
  wood: number;
  stone: number;
  flowers: number;
  coins?: number;
  ownedLand?: string[];
} | null = null;

const HUD_PREF_KEY = 'wonderrank.wonderland.hudOpen';

function readHudPref(): boolean {
  try {
    return localStorage.getItem(HUD_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

function writeHudPref(open: boolean) {
  try {
    localStorage.setItem(HUD_PREF_KEY, open ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function bindResourceHudToggle() {
  if (hudBound) return;
  hudBound = true;
  hudVisible = readHudPref();
  const btn = document.getElementById('bag-toggle') as HTMLButtonElement | null;
  const el = document.getElementById('resource-hud');
  const sync = () => {
    btn?.setAttribute('aria-pressed', hudVisible ? 'true' : 'false');
    btn?.setAttribute('title', hudVisible ? 'Hide counts' : 'Show counts');
    if (el) el.classList.toggle('show', hudVisible);
  };
  sync();
  let lastToggleAt = 0;
  const toggle = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    if (now - lastToggleAt < 280) return;
    lastToggleAt = now;
    hudVisible = !hudVisible;
    writeHudPref(hudVisible);
    sync();
    if (hudVisible && lastProgress) refreshResourceHud(lastProgress);
  };
  // pointerup for WebView (look-zone often eats click); click for desktop keyboard
  btn?.addEventListener('pointerup', toggle);
  btn?.addEventListener('click', toggle);
}

export function whisper(text: string, ms = 3800) {
  const el = document.getElementById('whisper');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => el.classList.remove('show'), ms);
}

/** Show a soft objective tip — auto-hides so it does not stay on screen. */
export function setObjective(text: string, opts?: { sticky?: boolean; ms?: number }) {
  const el = document.getElementById('objective');
  if (!el) return;
  if (!text) {
    el.textContent = '';
    el.classList.remove('show');
    lastObjective = '';
    window.clearTimeout(objectiveTimer);
    return;
  }
  if (text === lastObjective && el.classList.contains('show')) return;
  lastObjective = text;
  el.textContent = text;
  el.classList.add('show');
  window.clearTimeout(objectiveTimer);
  if (opts?.sticky) return;
  const ms = opts?.ms ?? 5500;
  objectiveTimer = window.setTimeout(() => {
    el.classList.remove('show');
  }, ms);
}

export function flashResource(kind?: string) {
  if (!hudVisible) return;
  const el = document.getElementById('resource-hud');
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
  if (kind) {
    const tip = document.getElementById('resource-tip');
    if (tip) {
      tip.textContent = `+ ${kind}`;
      tip.classList.add('show', 'pop');
      window.clearTimeout(tipTimer);
      tipTimer = window.setTimeout(() => tip.classList.remove('show', 'pop'), 1000);
    }
  }
}

export function refreshResourceHud(p: {
  wood: number;
  stone: number;
  flowers: number;
  coins?: number;
  ownedLand?: string[];
}) {
  lastProgress = p;
  const el = document.getElementById('resource-hud');
  if (!el) return;
  const coins = p.coins ?? 0;
  const plots = Math.max(0, (p.ownedLand?.length ?? 1) - 1);
  const key = `${p.wood}|${p.stone}|${p.flowers}|${coins}|${plots}`;
  if (el.dataset.hudKey === key && el.querySelector('.res')) {
    if (hudVisible) el.classList.add('show');
    else el.classList.remove('show');
    return;
  }
  const prev = el.dataset.hudKey;
  el.dataset.hudKey = key;

  if (!el.querySelector('.res')) {
    el.innerHTML = `
      <div class="res" data-k="wood"><span class="ico" aria-hidden="true">🪵</span><em>Wood</em><strong>0</strong></div>
      <div class="res" data-k="stone"><span class="ico" aria-hidden="true">🪨</span><em>Stone</em><strong>0</strong></div>
      <div class="res" data-k="flowers"><span class="ico" aria-hidden="true">🌸</span><em>Flowers</em><strong>0</strong></div>
      <div class="res" data-k="coins"><span class="ico" aria-hidden="true">✦</span><em>Coins</em><strong>0</strong></div>
      <div class="res" data-k="land"><span class="ico" aria-hidden="true">⌂</span><em>Land</em><strong>0</strong></div>
    `;
  }
  if (hudVisible) el.classList.add('show');
  else el.classList.remove('show');

  const target = { wood: p.wood, stone: p.stone, flowers: p.flowers, coins, land: plots };
  if (!prev) {
    Object.assign(displayed, target);
    writeHud(el, displayed);
    return;
  }
  if (hudVisible) flashResource();
  window.cancelAnimationFrame(tickRaf);
  const start = { ...displayed };
  const t0 = performance.now();
  const dur = 420;
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    (Object.keys(target) as Array<keyof typeof target>).forEach((key) => {
      displayed[key] = Math.round(start[key] + (target[key] - start[key]) * e);
    });
    writeHud(el, displayed, k < 1);
    if (k < 1) tickRaf = window.requestAnimationFrame(step);
    else {
      Object.assign(displayed, target);
      writeHud(el, displayed, false);
    }
  };
  tickRaf = window.requestAnimationFrame(step);
}

function writeHud(
  el: HTMLElement,
  vals: { wood: number; stone: number; flowers: number; coins: number; land: number },
  bouncing = false,
) {
  (Object.keys(vals) as Array<keyof typeof vals>).forEach((k) => {
    const res = el.querySelector(`.res[data-k="${k}"] strong`);
    if (!res) return;
    res.textContent = String(vals[k]);
    res.classList.toggle('bounce', bouncing);
  });
}
