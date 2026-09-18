import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook } from '../detective/CaseNotebook';
import type { PlayerController } from '../player/PlayerController';
import type { StoryDirector } from '../story/StoryDirector';
import type { InteractSystem } from '../interact/InteractSystem';
import { NPC } from '../npc/SuspectNpcs';
import { instantiateGlb, loadContainer } from '../world/loadGlb';

/**
 * Chase after hatch: runner flees tunnel → surface near mill → village path.
 * Drops water-system key; catching them starts combat.
 */
export class ChaseController {
  private runner: Entity | null = null;
  private active = false;
  private waypoint = 0;
  private path: Array<[number, number, number]> = [];
  private droppedKey = false;
  private caught = false;
  private ready = false;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly player: PlayerController,
    private readonly dialogue: DialogueManager,
    private readonly notebook: CaseNotebook,
    private readonly story: StoryDirector,
    private readonly interacts: InteractSystem,
  ) {
    app.on('update', (dt: number) => this.update(dt));
    void this.preloadRunner();
  }

  private async preloadRunner() {
    try {
      const asset = await loadContainer(this.app, NPC('e'), 'chase_runner');
      const root = new Entity('TunnelRunner');
      const mesh = instantiateGlb(asset, 'RunnerMesh');
      mesh.setLocalScale(0.85, 0.85, 0.85);
      root.addChild(mesh);
      root.enabled = false;
      this.root.addChild(root);
      this.runner = root;
    } catch {
      const root = new Entity('TunnelRunner');
      const body = new Entity('Body');
      body.addComponent('render', { type: 'capsule' });
      body.setLocalScale(0.5, 0.85, 0.5);
      body.setLocalPosition(0, 0.9, 0);
      const mat = new StandardMaterial();
      mat.diffuse = new Color(0.2, 0.18, 0.25);
      mat.update();
      if (body.render?.meshInstances[0]) body.render.meshInstances[0].material = mat;
      root.addChild(body);
      root.enabled = false;
      this.root.addChild(root);
      this.runner = root;
    }
    this.ready = true;
  }

  async start() {
    if (this.active || !this.runner) {
      // Wait briefly for GLB
      if (!this.runner) await new Promise((r) => setTimeout(r, 400));
      if (!this.runner || this.active) return;
    }
    const p = this.player.entity.getPosition();
    // Start ahead of player in tunnel, then climb out toward square
    this.path = [
      [p.x, -2.4, p.z - 8],
      [p.x - 2, -2.4, p.z - 14],
      [p.x - 4, -1.0, p.z - 10],
      [-14, 0, -38],
      [-10, 0, -28],
      [-4, 0, -18],
      [2, 0, -10],
      [4, 0, -4],
    ];
    this.active = true;
    this.caught = false;
    this.droppedKey = false;
    this.waypoint = 0;
    this.runner.enabled = true;
    this.runner.setPosition(this.path[0][0], this.path[0][1], this.path[0][2]);

    await this.dialogue.say([
      { speaker: 'narration', text: 'A figure freezes ahead — they heard you.' },
      { speaker: 'narration', text: 'They look back. Shock. Then they run.' },
      { speaker: 'system', text: '🏃 CHASE THEM\nHold SHIFT to sprint.' },
    ]);
    this.story.setObjective('🏃 CHASE — Hold SHIFT. Catch them before they vanish.');
    this.story.phase = 'chase';
  }

  private update(dt: number) {
    if (!this.active || this.caught || !this.runner || !this.ready) return;
    const target = this.path[Math.min(this.waypoint, this.path.length - 1)];
    const pos = this.runner.getPosition();
    const dx = target[0] - pos.x;
    const dz = target[2] - pos.z;
    const dist = Math.hypot(dx, dz);
    const speed = 8.5;
    if (dist < 0.55) {
      if (this.waypoint < this.path.length - 1) {
        this.waypoint += 1;
        if (this.waypoint === 4 && !this.droppedKey) this.dropKey(pos.x, pos.y, pos.z);
      } else {
        // Escaped to end — still force encounter
        void this.onCaught();
      }
    } else {
      const step = Math.min(1, (speed * dt) / dist);
      const y = pos.y + (target[1] - pos.y) * step;
      this.runner.setPosition(pos.x + dx * step, y, pos.z + dz * step);
      this.runner.setEulerAngles(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0);
    }

    const pp = this.player.entity.getPosition();
    const toPlayer = Math.hypot(pp.x - pos.x, pp.z - pos.z);
    if (toPlayer < 2.2 && this.waypoint >= 3) void this.onCaught();
  }

  private dropKey(x: number, y: number, z: number) {
    this.droppedKey = true;
    const key = new Entity('WaterSystemKey');
    key.addComponent('render', { type: 'box' });
    key.setLocalScale(0.35, 0.12, 0.55);
    key.setPosition(x, Math.max(0.2, y + 0.25), z + 0.4);
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.9, 0.75, 0.2);
    mat.emissive = new Color(0.35, 0.22, 0.05);
    mat.update();
    if (key.render?.meshInstances[0]) key.render.meshInstances[0].material = mat;
    this.app.root.addChild(key);

    this.interacts.add({
      id: 'water_system_key',
      kind: 'pickup',
      prompt: 'Pick up — Water System Key',
      position: { x, y: 1, z: z + 0.4 },
      radius: 2.6,
      once: true,
      onActivate: async () => {
        key.enabled = false;
        await this.dialogue.say([
          { speaker: 'system', text: '🔑 WATER SYSTEM KEY' },
          { speaker: 'thought', name: 'You', text: 'Heavy iron. Etched with the mill crest.' },
        ]);
        this.notebook.addEvidence({
          id: 'water_system_key',
          title: 'Water System Key',
          detail: 'Dropped in the chase. Opens the final floodgate.',
        });
        this.story.setObjective('🏃 Keep chasing — then use the key later.');
      },
    });
  }

  private async onCaught() {
    if (this.caught) return;
    this.caught = true;
    this.active = false;
    if (this.runner) this.runner.enabled = false;

    if (!this.notebook.evidence.some((e) => e.id === 'water_system_key')) {
      this.notebook.addEvidence({
        id: 'water_system_key',
        title: 'Water System Key',
        detail: 'Recovered as they fled. Opens the final floodgate.',
      });
      await this.dialogue.say([{ speaker: 'system', text: '🔑 WATER SYSTEM KEY — recovered.' }]);
    }

    await this.dialogue.say([
      { speaker: 'narration', text: 'You almost reach them — then shadows step from the dark.' },
      { speaker: 'narration', text: 'Two guards. Blades out.' },
      {
        speaker: 'system',
        text: '⚔ COMBAT\nLMB — attack\nRMB — block\nQ — dodge',
      },
    ]);
    this.story.setObjective('⚔ Defeat the guards.');
    this.story.phase = 'combat';
    this.story.event('bellwater.combat_start');
    (window as unknown as { __bellwaterStartCombat?: () => void }).__bellwaterStartCombat?.();
  }
}
