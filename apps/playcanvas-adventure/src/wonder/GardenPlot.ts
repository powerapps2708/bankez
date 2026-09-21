import { BLEND_NORMAL, Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import { getAudio } from '../audio/AudioManager';
import type { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { isLitePlay } from '../perf/litePlay';
import type { InteractSystem } from '../interact/InteractSystem';
import type { GardenStyle, IslandProgress } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { F, N, P, V } from '../world/AssetLibrary';
import type { CollisionWorld } from '../world/CollisionWorld';
import { flashResource, whisper } from './Whisper';

type Cost = { wood?: number; stone?: number; flowers?: number };

type Choice = {
  id: GardenStyle;
  title: string;
  blurb: string;
  tag: string;
  perk: string;
  cost: Cost;
};

const GARDEN_CHOICES: Choice[] = [
  {
    id: 'cottage',
    title: 'Cottage',
    blurb: 'A soft flower yard with a lantern and a place to sit.',
    tag: 'Beauty',
    perk: 'Harvest: +3 flowers every ~25s',
    cost: { wood: 2, flowers: 3 },
  },
  {
    id: 'vegetable',
    title: 'Vegetable',
    blurb: 'Crop rows and crates — your garden pays in timber.',
    tag: 'Harvest',
    perk: 'Harvest: +3 wood · +1 coin every ~30s',
    cost: { wood: 3, stone: 1, flowers: 1 },
  },
  {
    id: 'magical',
    title: 'Magical',
    blurb: 'Glowcaps and night light — rare finds for explorers.',
    tag: 'Wonder',
    perk: 'Harvest: +2 flowers · +2 stone every ~35s',
    cost: { wood: 2, stone: 2, flowers: 4 },
  },
];

const HARVEST_CD: Record<GardenStyle, number> = {
  cottage: 25,
  vegetable: 30,
  magical: 35,
};

/** Home garden — three meaningfully different yards. */
export class GardenPlot {

  private groundSample: ((x: number, z: number) => number) | null = null;

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSample = fn;
  }

  private gy(x: number, z: number, lift = 0) {
    return (this.groundSample ? this.groundSample(x, z) : 0) + lift;
  }
  private choosing = false;
  private choiceIndex = 0;
  private preview: Entity | null = null;
  private overlay: HTMLElement | null = null;
  private ownedByShop = false;
  private buildBeam: Entity | null = null;
  private pad: Entity | null = null;
  private built: Entity | null = null;
  private style: GardenStyle | null = null;
  private harvestCd = 0;
  private harvestReady = true;
  private camera: ThirdPersonCamera | null = null;
  private camRestore: { yaw: number; pitch: number; distance: number } | null = null;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly lib: AssetLibrary,
    private readonly collisions: CollisionWorld,
    private readonly interacts: InteractSystem,
    private readonly progress: IslandProgress,
  ) {
    void this.collisions;
  }

  setCamera(camera: ThirdPersonCamera) {
    this.camera = camera;
  }

  setOverlayBusy(busy: boolean) {
    this.ownedByShop = busy;
  }

  get isChoosing() {
    return this.choosing;
  }

  async init() {
    this.overlay = document.getElementById('build-choice-overlay');

    await this.lib.spawn(P('hedge'), 'GardenEdgeA', [0, this.gy(0, 14), 14], {
      parent: this.root,
      scale: 1.1,
      rotationY: 90,
    });
    await this.lib.spawn(P('hedge'), 'GardenEdgeB', [4, this.gy(4, 14), 14], {
      parent: this.root,
      scale: 1.1,
      rotationY: 90,
    });

    this.pad = new Entity('GardenPad');
    this.pad.addComponent('render', { type: 'box' });
    this.pad.setLocalScale(5.2, 0.06, 4);
    this.pad.setPosition(2, this.gy(2, 15, 0.03), 15);
    applyMat(this.pad, solid(0.32, 0.42, 0.26));
    this.root.addChild(this.pad);

    if (this.progress.data.gardenStyle) {
      this.style = this.progress.data.gardenStyle;
      await this.spawnGarden(this.style, false);
      this.registerHarvest(this.style);
      this.tintPad(this.style);
    } else {
      this.spawnBuildBeam();
      this.interacts.add({
        id: 'garden_build',
        kind: 'use',
        prompt: 'Build garden',
        detail: 'Need wood · stone · flowers',
        position: { x: 2, y: this.gy(2, 15, 1), z: 15 },
        radius: 2.6,
        once: false,
        onActivate: () => this.openChooser(),
      });
    }

    this.bindOverlay();
  }

  update(dt: number) {
    if (!this.style || this.harvestReady) return;
    this.harvestCd -= dt;
    if (this.harvestCd <= 0) {
      this.harvestReady = true;
      const it = this.interacts.items.find((x) => x.id === 'garden_harvest');
      if (it) {
        it.consumed = false;
        it.prompt = this.harvestPrompt(this.style);
      }
    }
  }

  private harvestPrompt(style: GardenStyle) {
    if (style === 'cottage') return 'Pick bouquet';
    if (style === 'vegetable') return 'Harvest crops';
    return 'Gather glowcaps';
  }

  private spawnBuildBeam() {
    const beam = new Entity('GardenBuildBeam');
    beam.addComponent('render', { type: 'cylinder' });
    beam.setLocalScale(0.22, 2.8, 0.22);
    beam.setPosition(2, this.gy(2, 15, 1.5), 15);
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.55, 0.95, 0.65);
    mat.emissive = new Color(0.35, 0.9, 0.5);
    mat.emissiveIntensity = 0.75;
    mat.opacity = 0.5;
    mat.blendType = BLEND_NORMAL;
    mat.useLighting = false;
    mat.update();
    if (beam.render?.meshInstances[0]) beam.render.meshInstances[0].material = mat;
    this.root.addChild(beam);
    this.buildBeam = beam;
  }

  private clearBuildBeam() {
    if (this.buildBeam) {
      this.buildBeam.destroy();
      this.buildBeam = null;
    }
  }

  private bindOverlay() {
    const overlay = this.overlay;
    if (!overlay || (overlay as HTMLElement & { __gardenBound?: boolean }).__gardenBound) return;
    (overlay as HTMLElement & { __gardenBound?: boolean }).__gardenBound = true;

    overlay.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (!this.choosing) return;
        e.preventDefault();
        e.stopPropagation();
        const i = Number((btn as HTMLElement).dataset.choice);
        if (!Number.isFinite(i)) return;
        this.choiceIndex = i;
        void this.refreshPreview();
        this.renderLabels();
      });
    });
    overlay.querySelector('#build-confirm')?.addEventListener('click', (e) => {
      if (!this.choosing) return;
      e.preventDefault();
      e.stopPropagation();
      void this.confirm();
    });
    overlay.querySelector('#build-cancel')?.addEventListener('click', (e) => {
      if (!this.choosing) return;
      e.preventDefault();
      e.stopPropagation();
      this.closeChooser();
    });
  }

  private openChooser() {
    if (this.ownedByShop) return;
    const anyAfford = GARDEN_CHOICES.some((c) => this.progress.canAfford(c.cost));
    if (!anyAfford) {
      whisper('Need more wood, stone, or flowers to plant a garden.');
      return;
    }
    getAudio()?.playUi();
    this.choosing = true;
    this.choiceIndex = GARDEN_CHOICES.findIndex((c) => this.progress.canAfford(c.cost));
    if (this.choiceIndex < 0) this.choiceIndex = 0;
    document.body.classList.add('choosing-build');
    if (this.overlay) {
      this.overlay.classList.add('show');
      this.overlay.style.display = 'grid';
    }
    this.focusPlotCamera();
    this.renderLabels();
    void this.refreshPreview();
    whisper('Look at the yard — tap a garden to preview.');
  }

  private closeChooser() {
    this.choosing = false;
    document.body.classList.remove('choosing-build');
    if (this.overlay) {
      this.overlay.classList.remove('show');
      this.overlay.style.display = 'none';
    }
    this.unfocusPlotCamera();
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
  }

  private focusPlotCamera() {
    if (!this.camera) return;
    this.camRestore = {
      yaw: this.camera.yaw,
      pitch: this.camera.pitch,
      distance: this.camera.distance,
    };
    this.camera.setShot([2, 5.0, 24], [2, 0.9, 15], { fov: 44 });
  }

  private unfocusPlotCamera() {
    if (!this.camera) return;
    this.camera.endCinematic(this.camRestore ?? undefined);
    this.camRestore = null;
  }

  private renderLabels() {
    if (!this.overlay) return;
    const choice = GARDEN_CHOICES[this.choiceIndex];
    const kicker = this.overlay.querySelector('#build-kicker');
    if (kicker) kicker.textContent = 'Home plot · choose a path';
    const title = this.overlay.querySelector('#build-title');
    if (title) title.textContent = 'Build Garden';
    const confirm = this.overlay.querySelector('#build-confirm') as HTMLButtonElement | null;
    if (confirm) {
      const ok = this.progress.canAfford(choice.cost);
      confirm.textContent = ok ? `Plant ${choice.title}` : 'Need resources';
      confirm.disabled = !ok;
      confirm.style.opacity = ok ? '1' : '0.55';
    }

    GARDEN_CHOICES.forEach((c, i) => {
      const btn = this.overlay?.querySelector(`[data-choice="${i}"]`) as HTMLElement | null;
      if (!btn) return;
      btn.style.display = '';
      const name = btn.querySelector('.name');
      const tag = btn.querySelector('.tag');
      if (name) name.textContent = c.title;
      if (tag) tag.textContent = c.tag;
      btn.classList.toggle('active', i === this.choiceIndex);
      btn.style.opacity = this.progress.canAfford(c.cost) ? '1' : '0.55';
    });
    this.overlay.querySelectorAll('[data-choice]').forEach((el) => {
      const btn = el as HTMLElement;
      const i = Number(btn.dataset.choice);
      if (!GARDEN_CHOICES[i]) btn.style.display = 'none';
    });

    const blurb = this.overlay.querySelector('#build-blurb');
    if (blurb) {
      blurb.innerHTML = `${choice.blurb}<br/><span style="color:#e8d2a0;opacity:.95">${choice.perk}</span>`;
    }

    const cost = this.overlay.querySelector('#build-cost');
    if (cost) {
      const d = this.progress.data;
      const chips: string[] = [];
      if (choice.cost.wood) {
        chips.push(
          `<span class="chip">Wood <strong>${choice.cost.wood}</strong> <em style="opacity:.5">/ ${d.wood}</em></span>`,
        );
      }
      if (choice.cost.stone) {
        chips.push(
          `<span class="chip">Stone <strong>${choice.cost.stone}</strong> <em style="opacity:.5">/ ${d.stone}</em></span>`,
        );
      }
      if (choice.cost.flowers) {
        chips.push(
          `<span class="chip">Flowers <strong>${choice.cost.flowers}</strong> <em style="opacity:.5">/ ${d.flowers}</em></span>`,
        );
      }
      cost.innerHTML = chips.join('');
    }
  }

  private async refreshPreview() {
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
    const style = GARDEN_CHOICES[this.choiceIndex].id;
    this.preview = await this.spawnGarden(style, true);
    this.tintPad(style);
  }

  private async confirm() {
    const choice = GARDEN_CHOICES[this.choiceIndex];
    if (!this.progress.spend(choice.cost)) {
      whisper('Not enough resources for that garden.');
      this.renderLabels();
      return;
    }
    const it = this.interacts.items.find((x) => x.id === 'garden_build');
    if (it) it.consumed = true;
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
    this.closeChooser();
    this.clearBuildBeam();
    getAudio()?.playGather();
    this.style = choice.id;
    this.built = await this.spawnGarden(choice.id, false, true);
    this.tintPad(choice.id);
    this.progress.setGarden(choice.id);
    this.registerHarvest(choice.id);
    whisper(
      choice.id === 'cottage'
        ? 'Cottage garden planted — pick bouquets here over time.'
        : choice.id === 'vegetable'
          ? 'Vegetable garden ready — harvest crops for wood and coins.'
          : 'Magical garden awakens — gather glowcaps for flowers and stone.',
    );
  }

  private registerHarvest(style: GardenStyle) {
    const existing = this.interacts.items.find((x) => x.id === 'garden_harvest');
    if (existing) {
      existing.consumed = false;
      existing.prompt = this.harvestPrompt(style);
      return;
    }
    this.interacts.add({
      id: 'garden_harvest',
      kind: 'use',
      prompt: this.harvestPrompt(style),
      position: { x: 2, y: 1, z: 15 },
      radius: 2.8,
      once: false,
      onActivate: () => this.doHarvest(),
    });
  }

  private doHarvest() {
    if (!this.style) return;
    if (!this.harvestReady) {
      whisper(`Still growing… ready in ${Math.ceil(this.harvestCd)}s.`);
      return;
    }
    this.harvestReady = false;
    this.harvestCd = HARVEST_CD[this.style];
    const it = this.interacts.items.find((x) => x.id === 'garden_harvest');
    if (it) {
      it.prompt = `Growing… ${Math.ceil(this.harvestCd)}s`;
    }

    if (this.style === 'cottage') {
      this.progress.addResource('flowers', 3);
      flashResource('flowers');
      whisper('A soft bouquet — +3 flowers.');
    } else if (this.style === 'vegetable') {
      this.progress.addResource('wood', 3);
      this.progress.addCoins(1);
      flashResource('wood');
      whisper('Crop haul — +3 wood · +1 coin.');
    } else {
      this.progress.addResource('flowers', 2);
      this.progress.addResource('stone', 2);
      flashResource('flowers');
      whisper('Glowcaps gathered — +2 flowers · +2 stone.');
    }
    getAudio()?.playGather();
  }

  private tintPad(style: GardenStyle) {
    if (!this.pad) return;
    if (style === 'cottage') applyMat(this.pad, solid(0.34, 0.48, 0.32));
    else if (style === 'vegetable') applyMat(this.pad, solid(0.42, 0.34, 0.22));
    else applyMat(this.pad, solid(0.22, 0.28, 0.4));
  }

  private async spawnGarden(style: GardenStyle, preview: boolean, animate = false) {
    if (!preview && this.built) {
      this.built.destroy();
      this.built = null;
    }
    const group = new Entity(preview ? 'GardenPreview' : 'GardenBuilt');
    group.setPosition(2, this.gy(2, 15, preview ? 0.08 : 0), 15);
    this.root.addChild(group);

    if (style === 'cottage') {
      // Flower beds + seating — cozy living yard
      await this.lib.spawn(N('Flower_3_Group'), 'c1', [-1.6, 0, -0.8], { parent: group, scale: 1.5 });
      await this.lib.spawn(N('Flower_4_Group'), 'c2', [1.5, 0, -0.6], { parent: group, scale: 1.45 });
      await this.lib.spawn(N('Flower_3_Group'), 'c3', [0.2, 0, 1.1], { parent: group, scale: 1.3 });
      await this.lib.spawn(N('Bush_Common_Flowers'), 'c4', [-0.2, 0, -1.4], { parent: group, scale: 1.25 });
      await this.lib.spawn(P('lantern'), 'c5', [2.0, 0, 1.0], { parent: group, scale: 1.05 });
      await this.lib.spawn(F('loungeChair'), 'c6', [-1.8, 0, 0.9], {
        parent: group,
        scale: 0.13,
        rotationY: 120,
      });
      await this.lib.spawn(F('pottedPlant'), 'c7', [1.8, 0, 1.2], { parent: group, scale: 0.12 });
    } else if (style === 'vegetable') {
      // Dirt rows, crates, fence — working farm patch
      const dirt = new Entity('VegDirt');
      dirt.addComponent('render', { type: 'box' });
      dirt.setLocalScale(4.4, 0.05, 3.2);
      dirt.setLocalPosition(0, 0.04, 0);
      applyMat(dirt, solid(0.38, 0.28, 0.16));
      group.addChild(dirt);

      for (let r = 0; r < 3; r++) {
        await this.lib.spawn(N('Grass_Wispy_Tall'), `veg_row_${r}`, [-1.4 + r * 1.3, 0, -0.6], {
          parent: group,
          scale: 1.4,
          rotationY: r * 12,
        });
        await this.lib.spawn(N('Plant_1_Big'), `veg_plant_${r}`, [-1.2 + r * 1.2, 0, 0.7], {
          parent: group,
          scale: 1.15 + r * 0.05,
        });
      }
      await this.lib.spawn(V('Prop_Crate'), 'veg_crate_a', [-1.8, 0, 1.2], { parent: group, scale: 0.65, rotationY: 15 });
      await this.lib.spawn(V('Prop_Crate'), 'veg_crate_b', [-1.1, 0, 1.35], { parent: group, scale: 0.5, rotationY: -20 });
      await this.lib.spawn(P('fence'), 'veg_fence', [0, 0, -1.7], { parent: group, scale: 1.05 });
      await this.lib.spawn(V('Prop_WoodenFence_Single'), 'veg_f2', [2.0, 0, 0], {
        parent: group,
        rotationY: 90,
      });
    } else {
      // Magical grove — mushrooms, ferns, cool glow (no heavy lights in preview)
      const ring = new Entity('MagRing');
      ring.addComponent('render', { type: 'cylinder' });
      ring.setLocalScale(3.6, 0.04, 3.6);
      ring.setLocalPosition(0, 0.05, 0);
      applyMat(ring, solid(0.18, 0.22, 0.34));
      group.addChild(ring);

      await this.lib.spawn(N('Mushroom_Common'), 'm1', [-1.3, 0, 0.4], { parent: group, scale: 1.9 });
      await this.lib.spawn(N('Mushroom_Common'), 'm2', [1.4, 0, -0.3], { parent: group, scale: 1.6, rotationY: 40 });
      await this.lib.spawn(N('Mushroom_Common'), 'm3', [0.2, 0, 1.2], { parent: group, scale: 1.35 });
      await this.lib.spawn(N('Fern_1'), 'm4', [-0.6, 0, -1.1], { parent: group, scale: 1.5 });
      await this.lib.spawn(N('Fern_1'), 'm5', [1.0, 0, 1.0], { parent: group, scale: 1.3 });
      await this.lib.spawn(N('Flower_4_Group'), 'm6', [0, 0, -0.2], { parent: group, scale: 1.2 });

      if (!preview && !isLitePlay()) {
        const glow = new Entity('MagGlow');
        glow.addComponent('light', {
          type: 'point',
          color: new Color(0.55, 0.75, 1),
          intensity: 0.55,
          range: 6,
          castShadows: false,
        });
        glow.setLocalPosition(0, 1.3, 0);
        group.addChild(glow);

        const orb = new Entity('MagOrb');
        orb.addComponent('render', { type: 'sphere' });
        orb.setLocalScale(0.28, 0.28, 0.28);
        orb.setLocalPosition(0, 1.5, 0);
        const om = new StandardMaterial();
        om.diffuse = new Color(0.5, 0.8, 1);
        om.emissive = new Color(0.4, 0.7, 1);
        om.emissiveIntensity = 1.2;
        om.useLighting = false;
        om.update();
        if (orb.render?.meshInstances[0]) orb.render.meshInstances[0].material = om;
        group.addChild(orb);
      }
    }

    if (animate && !isLitePlay()) {
      group.setLocalScale(0.2, 0.2, 0.2);
      await tweenScale(this.app, group, 1, 0.65);
    }
    return group;
  }
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.shininess = 12;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function tweenScale(app: Application, ent: Entity, target: number, sec: number) {
  return new Promise<void>((resolve) => {
    let t = 0;
    let settled = false;
    const start = ent.getLocalScale().x;
    const finish = () => {
      if (settled) return;
      settled = true;
      app.off('update', fn);
      ent.setLocalScale(target, target, target);
      resolve();
    };
    const fn = (dt: number) => {
      t += dt;
      const k = Math.min(1, t / Math.max(0.01, sec));
      const e = 1 - (1 - k) * (1 - k);
      const s = start + (target - start) * e;
      ent.setLocalScale(s, s, s);
      if (k >= 1) finish();
    };
    window.setTimeout(finish, Math.max(80, sec * 1000 + 250));
    app.on('update', fn);
  });
}
