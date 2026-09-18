/** Persistent detective notebook — suspects, evidence, notes. */

export type SuspectId = 'miller' | 'trader' | 'ferryman';

export type SuspectRecord = {
  id: SuspectId;
  role: string;
  name: string;
  blurb: string;
  motive: string;
  alibi: string;
  introduced: boolean;
  notes: string[];
};

export type EvidenceRecord = {
  id: string;
  title: string;
  detail: string;
  linkedSuspect?: SuspectId;
};

export class CaseNotebook {
  suspects: Record<SuspectId, SuspectRecord> = {
    miller: {
      id: 'miller',
      role: 'MILLER',
      name: 'Harren',
      blurb: 'Knows Bellwater’s water system.',
      motive: 'The mill has been losing business — the council plans to replace it.',
      alibi: 'Says he was home when the floodgate opened.',
      introduced: false,
      notes: [],
    },
    trader: {
      id: 'trader',
      role: 'TRADER',
      name: 'Sera',
      blurb: 'Travels between Bellwater and the coast.',
      motive: 'Her smuggling route depends on the old flood tunnels staying hidden.',
      alibi: 'Claims she was unloading crates at the dock.',
      introduced: false,
      notes: [],
    },
    ferryman: {
      id: 'ferryman',
      role: 'FERRYMAN',
      name: 'Orrin',
      blurb: 'Controls transport to the old reservoir route.',
      motive: 'Someone has been paying him to move equipment at night.',
      alibi: 'Says the boat was stolen — he never left shore.',
      introduced: false,
      notes: [],
    },
  };

  evidence: EvidenceRecord[] = [];
  notes: string[] = [];
  private readonly panel: HTMLElement;
  private readonly body: HTMLElement;
  private open = false;

  constructor() {
    this.panel = document.getElementById('notebook') as HTMLElement;
    this.body = document.getElementById('notebook-body') as HTMLElement;
    const toggle = document.getElementById('notebook-toggle');
    const close = document.getElementById('notebook-close');
    toggle?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
    });
    close?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.setOpen(false);
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyJ') {
        e.preventDefault();
        this.toggle();
      }
      if (e.code === 'Escape' && this.open) this.setOpen(false);
    });
  }

  get isOpen() {
    return this.open;
  }

  toggle() {
    this.setOpen(!this.open);
  }

  setOpen(on: boolean) {
    this.open = on;
    this.panel?.classList.toggle('show', on);
    if (on) {
      this.render();
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
  }

  introduceSuspect(id: SuspectId) {
    this.suspects[id].introduced = true;
    this.render();
  }

  addEvidence(ev: EvidenceRecord) {
    if (this.evidence.some((e) => e.id === ev.id)) return;
    this.evidence.push(ev);
    this.render();
  }

  addNote(text: string) {
    this.notes.push(text);
    this.render();
  }

  addSuspectNote(id: SuspectId, text: string) {
    this.suspects[id].notes.push(text);
    this.render();
  }

  private render() {
    if (!this.body) return;
    const intro = Object.values(this.suspects).filter((s) => s.introduced);
    const suspectsHtml =
      intro.length === 0
        ? `<p class="nb-empty">No suspects identified yet.</p>`
        : intro
            .map(
              (s) => `
        <div class="nb-card">
          <div class="nb-role">${s.role}</div>
          <div class="nb-name">${s.name}</div>
          <p>${s.blurb}</p>
          <p><strong>Motive</strong> — ${s.motive}</p>
          <p><strong>Alibi</strong> — ${s.alibi}</p>
          ${s.notes.map((n) => `<p class="nb-note">• ${n}</p>`).join('')}
        </div>`,
            )
            .join('');

    const evidenceHtml =
      this.evidence.length === 0
        ? `<p class="nb-empty">No evidence collected.</p>`
        : this.evidence
            .map(
              (e) => `
        <div class="nb-card">
          <div class="nb-role">EVIDENCE</div>
          <div class="nb-name">${e.title}</div>
          <p>${e.detail}</p>
        </div>`,
            )
            .join('');

    const notesHtml =
      this.notes.length === 0
        ? ''
        : `<div class="nb-section"><h3>Notes</h3>${this.notes.map((n) => `<p class="nb-note">• ${n}</p>`).join('')}</div>`;

    this.body.innerHTML = `
      <div class="nb-section"><h3>Suspects</h3>${suspectsHtml}</div>
      <div class="nb-section"><h3>Evidence</h3>${evidenceHtml}</div>
      ${notesHtml}
    `;
  }
}
