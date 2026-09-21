import type { AdventureInput } from '../input/AdventureInput';

/**
 * Phone / embedded controls only (laptop keeps keyboard + mouse):
 * - Left half: floating move stick (push hard = sprint)
 * - Right half drag: look (top/bottom corners carved out for HUD + USE/JUMP)
 * - USE + JUMP live in #touch-actions above every other layer
 */
export function bindMobileControls(input: AdventureInput) {
  const root = document.getElementById('touch-ui');
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const forceTouch =
    params.get('embedded') === '1' ||
    params.get('touch') === '1' ||
    document.body.classList.contains('embedded');
  const coarse =
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0;
  if (!forceTouch && !coarse) return;

  document.body.classList.add('touch-play');
  root.style.display = 'block';
  const actions = document.getElementById('touch-actions');
  if (actions) actions.style.display = 'block';

  const stickZone = document.getElementById('stick-zone');
  const stickBase = document.getElementById('stick-base');
  const stickKnob = document.getElementById('stick-knob');
  const lookZone = document.getElementById('look-zone');

  let moveId: number | null = null;
  let lookId: number | null = null;
  let originX = 0;
  let originY = 0;
  let lastLookX = 0;
  let lastLookY = 0;

  const maxRadius = () => {
    const short = Math.min(window.innerWidth, window.innerHeight);
    const landscape = window.innerWidth >= window.innerHeight;
    // Landscape phones: slightly larger stick for thumb reach without eating the view
    const base = landscape ? short * 0.12 : short * 0.1;
    return Math.max(48, Math.min(landscape ? 72 : 64, base));
  };

  const clearMove = () => {
    moveId = null;
    if (stickBase) stickBase.style.opacity = '0';
    if (stickKnob) stickKnob.style.transform = 'translate(-50%, -50%)';
    input.setVirtualMove(0, 0);
    input.setVirtualSprint(false);
  };

  const clearLook = () => {
    lookId = null;
  };

  const placeStick = (x: number, y: number) => {
    if (!stickBase || !stickKnob) return;
    stickBase.style.opacity = '1';
    stickBase.style.left = `${x}px`;
    stickBase.style.top = `${y}px`;
    stickKnob.style.left = '50%';
    stickKnob.style.top = '50%';
    stickKnob.style.transform = 'translate(-50%, -50%)';
  };

  const updateStick = (x: number, y: number) => {
    const dx = x - originX;
    const dy = y - originY;
    const r = maxRadius();
    const len = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(len, r);
    const nx = (dx / len) * clamped;
    const ny = (dy / len) * clamped;
    if (stickKnob) {
      stickKnob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
    }
    const mag = clamped / r;
    input.setVirtualMove(nx / r, ny / r);
    input.setVirtualSprint(mag > 0.78);
  };

  stickZone?.addEventListener(
    'pointerdown',
    (e) => {
      e.preventDefault();
      clearMove();
      moveId = e.pointerId;
      originX = e.clientX;
      originY = e.clientY;
      placeStick(originX, originY);
      updateStick(originX, originY);
    },
    { passive: false },
  );

  lookZone?.addEventListener(
    'pointerdown',
    (e) => {
      e.preventDefault();
      clearLook();
      lookId = e.pointerId;
      lastLookX = e.clientX;
      lastLookY = e.clientY;
    },
    { passive: false },
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId === moveId) {
        e.preventDefault();
        updateStick(e.clientX, e.clientY);
      } else if (e.pointerId === lookId) {
        e.preventDefault();
        const dx = e.clientX - lastLookX;
        const dy = e.clientY - lastLookY;
        lastLookX = e.clientX;
        lastLookY = e.clientY;
        input.addVirtualLook(dx * 1.35, dy * 1.2);
      }
    },
    { passive: false },
  );

  const endPointer = (e: PointerEvent) => {
    if (e.pointerId === moveId) clearMove();
    if (e.pointerId === lookId) clearLook();
  };
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  /** touchstart + pointerdown — Android WebViews often drop one or the other */
  const tapBtn = (id: string, fire: () => void) => {
    const el = document.getElementById(id);
    if (!el) return;
    let last = 0;
    const go = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (now - last < 120) return;
      last = now;
      fire();
    };
    el.addEventListener('touchstart', go, { passive: false });
    el.addEventListener('pointerdown', go, { passive: false });
  };
  tapBtn('btn-interact', () => input.queueVirtualInteract());
  tapBtn('btn-jump', () => input.queueVirtualJump());

  window.addEventListener('blur', () => {
    clearMove();
    clearLook();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearMove();
      clearLook();
    }
  });

  clearMove();
}
