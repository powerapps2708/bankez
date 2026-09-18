import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { InteractSystem } from '../interact/InteractSystem';
import type { StoryDirector } from '../story/StoryDirector';
import { setMillWheelSpeed } from '../world/StoryLandmarks';

type GateId = 'main' | 'overflow' | 'drain' | 'flood';

/**
 * Real channel puzzle: approach mill → open control panel → click gates.
 * Wrong setups show consequences; correct config restarts the wheel.
 */
export class WatermillPuzzle {
  private readonly state: Record<GateId, boolean> = {
    main: true,
    overflow: false,
    drain: false,
    flood: true,
  };
  private solved = false;
  private panelOpen = false;
  private readonly flowVisuals: Record<GateId, Entity> = {} as never;
  private readonly statusEl: HTMLElement;
  private readonly panel: HTMLElement;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly dialogue: DialogueManager,
    private readonly story: StoryDirector,
    private readonly interacts: InteractSystem,
    private readonly millPos: { x: number; z: number },
  ) {
    this.panel = document.getElementById('mill-panel') as HTMLElement;
    this.statusEl = document.getElementById('mill-status') as HTMLElement;
    this.buildWorldFlows();
    this.wirePanel();
    this.refreshUi();

    this.interacts.add({
      id: 'watermill_console',
      kind: 'use',
      prompt: 'Open — Channel controls',
      position: { x: millPos.x + 3.5, y: 1, z: millPos.z + 2.5 },
      radius: 3.5,
      onActivate: async () => {
        if (this.solved) {
          await this.dialogue.thought('The channels are stable. The wheel turns again.');
          return;
        }
        this.openPanel();
      },
    });
  }

  private buildWorldFlows() {
    const baseX = this.millPos.x - 2;
    const baseZ = this.millPos.z + 5;
    const ids: GateId[] = ['main', 'overflow', 'drain', 'flood'];
    ids.forEach((id, i) => {
      const flow = new Entity(`ChannelFlow_${id}`);
      flow.addComponent('render', { type: 'box' });
      flow.setLocalScale(1.8, 0.12, 6);
      flow.setPosition(baseX + i * 2.4, 0.1, baseZ);
      this.root.addChild(flow);
      this.flowVisuals[id] = flow;
    });
    this.paintFlows();
  }

  private wirePanel() {
    if (!this.panel) return;
    this.panel.querySelectorAll('[data-gate]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.gate as GateId;
        if (!id || this.solved) return;
        this.state[id] = !this.state[id];
        this.refreshUi();
        this.paintFlows();
        this.evaluate();
      });
    });
    document.getElementById('mill-panel-close')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.closePanel();
    });
  }

  private openPanel() {
    this.panelOpen = true;
    this.panel?.classList.add('show');
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.refreshUi();
    this.statusEl.textContent =
      'Balance the channels. Floodgate must CLOSE. Overflow + Drain must OPEN. Main stays OPEN.';
  }

  closePanel() {
    this.panelOpen = false;
    this.panel?.classList.remove('show');
  }

  get isOpen() {
    return this.panelOpen;
  }

  private refreshUi() {
    if (!this.panel) return;
    for (const id of Object.keys(this.state) as GateId[]) {
      const btn = this.panel.querySelector(`[data-gate="${id}"]`) as HTMLElement | null;
      if (!btn) continue;
      const open = this.state[id];
      btn.classList.toggle('open', open);
      btn.classList.toggle('closed', !open);
      const label = btn.querySelector('.gate-state');
      if (label) label.textContent = open ? 'OPEN' : 'CLOSED';
    }
  }

  private paintFlows() {
    for (const id of Object.keys(this.flowVisuals) as GateId[]) {
      const mat = new StandardMaterial();
      if (this.state[id]) {
        mat.diffuse = new Color(0.15, 0.55, 0.68);
        mat.emissive = new Color(0.08, 0.2, 0.26);
      } else {
        mat.diffuse = new Color(0.28, 0.28, 0.3);
      }
      mat.update();
      const mi = this.flowVisuals[id].render?.meshInstances?.[0];
      if (mi) mi.material = mat;
      this.flowVisuals[id].setLocalScale(1.8, this.state[id] ? 0.18 : 0.06, 6);
    }
  }

  private async evaluate() {
    const { main, overflow, drain, flood } = this.state;

    if (flood) {
      this.statusEl.textContent = '⚠ Pressure dumping into the flood channel — CLOSE the floodgate!';
      return;
    }
    if (main && (!overflow || !drain)) {
      this.statusEl.textContent = '⚠ Main is surging with nowhere to spill — open Overflow AND Drain.';
      return;
    }
    if (!main) {
      this.statusEl.textContent = '⚠ Mill has no feed — open the Main channel.';
      return;
    }
    if (main && overflow && drain && !flood) {
      this.solved = true;
      this.statusEl.textContent = '✓ Channels balanced. Mill wheel restarting…';
      const wheel = this.root.findByName('MillWheel') as Entity | null;
      if (wheel) setMillWheelSpeed(wheel, 48);
      this.closePanel();
      this.story.setObjective('THE FLOOD HAS BEEN STOPPED.');
      await this.dialogue.say([
        { speaker: 'narration', text: 'Water finds its path. The mill wheel shudders… then turns.' },
        { speaker: 'narration', text: 'THE FLOOD HAS BEEN STOPPED.' },
        { speaker: 'narration', text: 'Wait… the water isn’t only from the village.' },
        { speaker: 'narration', text: 'There’s another route beneath the mill.' },
      ]);
      this.story.setObjective('🔎 Enter the hatch under the mill.');
      this.story.phase = 'tunnel';
      this.story.event('bellwater.flood_stopped');
    }
  }
}
