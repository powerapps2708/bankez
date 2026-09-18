/**
 * Adventure input — keyboard/mouse + modifier resync so Shift never "dies"
 * after pointer-lock / dialogue clicks (browsers drop keyup and never re-fire keydown).
 */
export type AdventureInputState = {
  moveX: number;
  moveZ: number;
  lookDx: number;
  lookDy: number;
  walk: boolean;
  sprint: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  buyPressed: boolean;
  attackPressed: boolean;
  blockHeld: boolean;
  dodgePressed: boolean;
};

export class AdventureInput {
  private keys = new Set<string>();
  private lookDx = 0;
  private lookDy = 0;
  private jumpQueued = false;
  private interactQueued = false;
  private buyQueued = false;
  private attackQueued = false;
  private dodgeQueued = false;
  private rightMouse = false;
  /** Live modifier flags — resynced from every keyboard/mouse event. */
  private shiftDown = false;
  private ctrlDown = false;
  private altDown = false;

  virtualMove = { x: 0, z: 0 };
  virtualLook = { dx: 0, dy: 0 };
  virtualSprint = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const onKeyDown = (e: KeyboardEvent) => {
      this.syncModifiers(e);
      this.keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpQueued = true;
      }
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        this.interactQueued = true;
      }
      if (e.code === 'KeyB') {
        e.preventDefault();
        this.buyQueued = true;
        this.interactQueued = true;
      }
      if (e.code === 'KeyQ') this.dodgeQueued = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
      // Shift keyup is unreliable after pointer-lock — clear by code first, then resync.
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!this.keys.has('ShiftLeft') && !this.keys.has('ShiftRight')) {
          this.shiftDown = false;
        }
      }
      this.syncModifiers(e);
      if (!e.shiftKey) {
        this.shiftDown = false;
        this.keys.delete('ShiftLeft');
        this.keys.delete('ShiftRight');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    // Blur: clear sticky keys, but modifiers re-sync on next event
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.shiftDown = false;
      this.ctrlDown = false;
      this.altDown = false;
      this.rightMouse = false;
      this.virtualSprint = false;
      this.virtualMove.x = 0;
      this.virtualMove.z = 0;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.shiftDown = false;
        this.ctrlDown = false;
        this.altDown = false;
        this.virtualSprint = false;
        this.virtualMove.x = 0;
        this.virtualMove.z = 0;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      // Lock transitions often drop modifier keyups — force clear then resync on next event
      this.shiftDown = false;
      this.keys.delete('ShiftLeft');
      this.keys.delete('ShiftRight');
    });

    canvas.addEventListener('mousemove', (e) => {
      this.syncModifiers(e);
      if (document.pointerLockElement !== canvas && e.buttons === 0) return;
      this.lookDx += e.movementX;
      this.lookDy += e.movementY;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.syncModifiers(e);
      if (e.button === 0) this.attackQueued = true;
      if (e.button === 2) this.rightMouse = true;
    });
    canvas.addEventListener('mouseup', (e) => {
      this.syncModifiers(e);
      if (e.button === 2) this.rightMouse = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private syncModifiers(e: KeyboardEvent | MouseEvent) {
    this.shiftDown = !!e.shiftKey;
    this.ctrlDown = !!e.ctrlKey;
    this.altDown = !!e.altKey;
  }

  setVirtualMove(x: number, z: number) {
    this.virtualMove.x = clamp(x, -1, 1);
    this.virtualMove.z = clamp(z, -1, 1);
  }

  addVirtualLook(dx: number, dy: number) {
    this.virtualLook.dx += dx;
    this.virtualLook.dy += dy;
  }

  setVirtualSprint(on: boolean) {
    this.virtualSprint = on;
  }

  queueVirtualJump() {
    this.jumpQueued = true;
  }

  queueVirtualInteract() {
    this.interactQueued = true;
  }

  queueVirtualBuy() {
    this.buyQueued = true;
    this.interactQueued = true;
  }

  sample(): AdventureInputState {
    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    moveX += this.virtualMove.x;
    moveZ += this.virtualMove.z;
    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const lookDx = this.lookDx + this.virtualLook.dx;
    const lookDy = this.lookDy + this.virtualLook.dy;
    this.lookDx = 0;
    this.lookDy = 0;
    this.virtualLook.dx = 0;
    this.virtualLook.dy = 0;

    const jumpPressed = this.jumpQueued;
    const interactPressed = this.interactQueued;
    const buyPressed = this.buyQueued;
    const attackPressed = this.attackQueued;
    const dodgePressed = this.dodgeQueued;
    this.jumpQueued = false;
    this.interactQueued = false;
    this.buyQueued = false;
    this.attackQueued = false;
    this.dodgeQueued = false;

    // Heal sticky Shift: key Set + live flag (browsers drop keyup after long hold / lock)
    const shiftHeld =
      this.shiftDown || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    if (!shiftHeld) {
      this.shiftDown = false;
      this.keys.delete('ShiftLeft');
      this.keys.delete('ShiftRight');
    } else {
      this.shiftDown = true;
    }

    return {
      moveX,
      moveZ,
      lookDx,
      lookDy,
      walk: this.ctrlDown || this.altDown,
      sprint: (shiftHeld || this.virtualSprint) && !this.ctrlDown,
      jumpPressed,
      interactPressed,
      buyPressed,
      attackPressed,
      blockHeld: this.rightMouse,
      dodgePressed,
    };
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
