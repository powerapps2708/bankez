import { useEffect } from 'react';
import type { GameRefs } from '@/components/world3d/game/gameState';

const GAME_KEYS = new Set([
  'w',
  'a',
  's',
  'd',
  ' ',
  'shift',
  'c',
  'e',
  'r',
  'escape',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
]);

export function useGameInputWeb(
  refs: React.MutableRefObject<GameRefs>,
  enabled: boolean,
  focusRef?: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (GAME_KEYS.has(k)) e.preventDefault();

      const input = refs.current.input;
      if (k === 'w' || k === 'arrowup') input.forward = 1;
      if (k === 's' || k === 'arrowdown') input.forward = -1;
      if (k === 'a' || k === 'arrowleft') input.strafe = -1;
      if (k === 'd' || k === 'arrowright') input.strafe = 1;
      if (k === 'shift') input.sprint = true;
      if (k === ' ') {
        input.jumpQueued = true;
        e.preventDefault();
      }
      if (k === 'e') input.interact = true;
      if (k === 'c') toggleSit(refs);
      if (k === 'r') input.rotatePlace = true;
      if (k === 'escape') input.cancel = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const input = refs.current.input;
      const k = e.key.toLowerCase();
      if ((k === 'w' || k === 'arrowup') && input.forward === 1) input.forward = 0;
      if ((k === 's' || k === 'arrowdown') && input.forward === -1) input.forward = 0;
      if ((k === 'a' || k === 'arrowleft') && input.strafe === -1) input.strafe = 0;
      if ((k === 'd' || k === 'arrowright') && input.strafe === 1) input.strafe = 0;
      if (k === 'shift') input.sprint = false;
    };

    const onWheel = (e: WheelEvent) => {
      refs.current.cameraDistance = Math.max(
        4,
        Math.min(14, refs.current.cameraDistance + e.deltaY * 0.004),
      );
    };

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 || e.button === 2) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        focusRef?.current?.focus?.();
      }
    };
    const onMouseUp = () => {
      dragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      refs.current.input.cameraDx += (e.clientX - lastX) * 0.004;
      refs.current.input.cameraDy += (e.clientY - lastY) * 0.003;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [enabled, focusRef, refs]);
}

export function applyTouchMoveInput(
  refs: React.MutableRefObject<GameRefs>,
  forward: number,
  strafe: number,
) {
  const g = refs.current;
  if (g.sitting) return;
  g.input.forward = forward;
  g.input.strafe = strafe;
}

export function applyTouchCameraInput(
  refs: React.MutableRefObject<GameRefs>,
  dx: number,
  dy: number,
) {
  refs.current.input.cameraDx += dx;
  refs.current.input.cameraDy += dy;
}

export function queueJumpInput(refs: React.MutableRefObject<GameRefs>) {
  refs.current.input.jumpQueued = true;
}

export function setSprintInput(refs: React.MutableRefObject<GameRefs>, active: boolean) {
  const g = refs.current;
  if (g.sitting) {
    g.input.sprint = false;
    g.sprinting = false;
    return;
  }
  g.input.sprint = active;
  if (!active) g.sprinting = false;
}

export function toggleSit(refs: React.MutableRefObject<GameRefs>): boolean {
  const g = refs.current;
  if (g.mode !== 'explore') return g.sitting;

  if (g.sitting) {
    g.sitting = false;
    return false;
  }

  if (g.grounded) {
    g.sitting = true;
    g.input.forward = 0;
    g.input.strafe = 0;
    g.input.sprint = false;
    g.playerVel.set(0, 0, 0);
    g.sprinting = false;
  }

  return g.sitting;
}

export function clearPlayerActionState(refs: React.MutableRefObject<GameRefs>) {
  const g = refs.current;
  g.sitting = false;
  g.input.sprint = false;
  g.sprinting = false;
  g.input.forward = 0;
  g.input.strafe = 0;
}
