/** Click/tap-to-advance dialogue. Lines stay until the player continues. */

export type DialogueSpeaker = 'npc' | 'thought' | 'narration' | 'system';

export type DialogueLine = {
  speaker?: DialogueSpeaker;
  name?: string;
  text: string;
};

type QueueItem = {
  lines: DialogueLine[];
  onComplete?: () => void;
};

export class DialogueManager {
  private readonly root: HTMLElement;
  private readonly nameEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private queue: QueueItem[] = [];
  private index = 0;
  private active: QueueItem | null = null;
  private opened = false;
  private advanceBound: (e: Event) => void;

  constructor() {
    this.root = document.getElementById('dialogue') as HTMLElement;
    this.nameEl = document.getElementById('dialogue-name') as HTMLElement;
    this.textEl = document.getElementById('dialogue-text') as HTMLElement;
    this.hintEl = document.getElementById('dialogue-hint') as HTMLElement;
    if (!this.root || !this.nameEl || !this.textEl || !this.hintEl) {
      throw new Error('Dialogue DOM missing — check index.html');
    }

    this.advanceBound = (e: Event) => {
      if (!this.opened) return;
      e.preventDefault();
      e.stopPropagation();
      this.advance();
    };
    this.root.addEventListener('pointerdown', this.advanceBound);
    window.addEventListener('keydown', (e) => {
      if (!this.opened) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        this.advance();
      }
    });
  }

  get isOpen() {
    return this.opened;
  }

  /** Say one or more lines; resolves when the player finishes the whole batch. */
  say(lines: DialogueLine[] | string, onComplete?: () => void): Promise<void> {
    const normalized: DialogueLine[] =
      typeof lines === 'string' ? [{ speaker: 'narration', text: lines }] : lines;
    return new Promise((resolve) => {
      this.queue.push({
        lines: normalized,
        onComplete: () => {
          onComplete?.();
          resolve();
        },
      });
      if (!this.active) this.startNext();
    });
  }

  thought(text: string) {
    return this.say([{ speaker: 'thought', name: 'You', text }]);
  }

  npc(name: string, text: string) {
    return this.say([{ speaker: 'npc', name, text }]);
  }

  private startNext() {
    const next = this.queue.shift() ?? null;
    this.active = next;
    this.index = 0;
    if (!next) {
      this.hide();
      return;
    }
    this.showLine(next.lines[0]);
  }

  private showLine(line: DialogueLine) {
    this.opened = true;
    this.root.classList.add('show');
    this.root.setAttribute('data-speaker', line.speaker || 'narration');
    if (line.speaker === 'thought') {
      this.nameEl.textContent = line.name || 'You';
    } else if (line.speaker === 'system') {
      this.nameEl.textContent = '';
    } else {
      this.nameEl.textContent = line.name || '';
    }
    this.textEl.textContent = line.text;
    this.hintEl.textContent = 'Click to continue';
    // Release pointer lock so clicks hit dialogue
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  private advance() {
    if (!this.active) return;
    this.index += 1;
    if (this.index >= this.active.lines.length) {
      const done = this.active.onComplete;
      this.active = null;
      done?.();
      this.startNext();
      return;
    }
    this.showLine(this.active.lines[this.index]);
  }

  private hide() {
    this.opened = false;
    this.root.classList.remove('show');
  }
}
