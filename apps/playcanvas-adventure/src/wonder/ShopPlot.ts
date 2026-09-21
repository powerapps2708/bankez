import {
  Color,
  Entity,
  StandardMaterial,
  type Application,
  BLEND_NORMAL,
} from 'playcanvas';
import type { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import type { InteractSystem } from '../interact/InteractSystem';
import type { IslandProgress, ShopStyle } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { F, N, P, V } from '../world/AssetLibrary';
import { CELL, buildModularHouse } from '../world/ModularHouse';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { HouseZones } from '../world/HouseZones';
import { whisper } from './Whisper';
import { getAudio } from '../audio/AudioManager';
import { createVillager } from './Villagers';
import { SHOP_CHOICES, shopFootprint, shopOpenWhisper } from './ShopCatalog';
import {
  dressBookshopInterior,
  dressCafeInterior,
  dressFloristInterior,
  dressGeneralInterior,
  dressRestaurantInterior,
  dressShopExterior,
  dressToyShopInterior,
  hangCuteShopSign,
  paintShopBuilding,
} from './ShopLooks';

const COST = { wood: 4, stone: 2, flowers: 2 };

type CustomerWp = { x: number; z: number; wait: number; buy?: boolean };

function isLitePlay() {
  return (
    typeof document !== 'undefined' &&
    (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'))
  );
}

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

/**
 * Town shop plot — pick bakery, florist, bookshop, restaurant, café, toys, or general store.
 */
export class ShopPlot {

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
  private customers: Entity[] = [];
  private waypoints: CustomerWp[] = [];
  private shopRoot: Entity | null = null;
  private coinTimer = 0;
  private buyWhisperAt = 0;
  private shopStyle: ShopStyle | null = null;
  private readonly plot = { x: 18, z: -4 };
  private camera: ThirdPersonCamera | null = null;
  private camRestore: { yaw: number; pitch: number; distance: number } | null = null;
  /** Fired once when the player finishes building the town shop. */
  onShopOpened: ((style: ShopStyle) => void) | null = null;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly lib: AssetLibrary,
    private readonly collisions: CollisionWorld,
    private readonly interacts: InteractSystem,
    private readonly houses: HouseZones,
    private readonly progress: IslandProgress,
  ) {}

  setCamera(camera: ThirdPersonCamera) {
    this.camera = camera;
  }

  get isChoosing() {
    return this.choosing;
  }

  async init() {
    this.overlay = document.getElementById('build-choice-overlay');

    const pad = new Entity('ShopPlotPad');
    pad.addComponent('render', { type: 'box' });
    pad.setLocalScale(7.5, 0.07, 6.5);
    pad.setPosition(this.plot.x, this.gy(this.plot.x, this.plot.z, 0.03), this.plot.z);
    applyMat(pad, solid(0.4, 0.36, 0.3));
    this.root.addChild(pad);

    await this.lib.spawn(
      P('fence'),
      'ShopFenceA',
      [this.plot.x - 3.5, this.gy(this.plot.x - 3.5, this.plot.z + 3), this.plot.z + 3],
      { parent: this.root, scale: 1.15 },
    );
    await this.lib.spawn(
      P('fence'),
      'ShopFenceB',
      [this.plot.x + 3.5, this.gy(this.plot.x + 3.5, this.plot.z + 3), this.plot.z + 3],
      { parent: this.root, scale: 1.15 },
    );
    await this.lib.spawn(
      P('lantern'),
      'ShopPlotLamp',
      [this.plot.x - 3.2, this.gy(this.plot.x - 3.2, this.plot.z - 2.5), this.plot.z - 2.5],
      { parent: this.root, scale: 1.15 },
    );

    if (this.progress.data.shopStyle) {
      await this.spawnShop(this.progress.data.shopStyle, false);
    } else {
      await this.lib.spawn(P('stall'), 'EmptyShopStall', [
        this.plot.x,
        this.gy(this.plot.x, this.plot.z + 1.5),
        this.plot.z + 1.5,
      ], {
        parent: this.root,
        scale: 1.1,
        rotationY: 180,
      });
      const beam = new Entity('ShopBuildBeam');
      beam.addComponent('render', { type: 'cylinder' });
      beam.setLocalScale(0.4, 2.6, 0.4);
      beam.setPosition(this.plot.x, this.gy(this.plot.x, this.plot.z, 1.3), this.plot.z);
      applyMat(beam, softBuildBeam());
      this.root.addChild(beam);
      const mote = new Entity('ShopBuildMote');
      // Point light on empty plot freezes phones — emissive beam only
      if (!isLitePlay()) {
        mote.addComponent('light', {
          type: 'point',
          color: new Color(1, 0.85, 0.55),
          intensity: 0.65,
          range: 6,
          castShadows: false,
        });
        mote.setPosition(this.plot.x, this.gy(this.plot.x, this.plot.z, 1.8), this.plot.z);
        this.root.addChild(mote);
      }

      this.interacts.add({
        id: 'shop_build',
        kind: 'use',
        prompt: 'Build here',
        detail: `Need ${COST.wood} wood · ${COST.stone} stone · ${COST.flowers} flowers`,
        position: { x: this.plot.x, y: 1, z: this.plot.z },
        radius: 5.5,
        once: false,
        onActivate: () => this.openChooser(),
      });
    }

    this.bindOverlay();
  }

  private bindOverlay() {
    const overlay = this.overlay;
    if (!overlay) return;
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
    window.addEventListener('keydown', (e) => {
      if (!this.choosing) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE') {
        e.preventDefault();
        void this.confirm();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        this.closeChooser();
      }
    });
  }

  private openChooser() {
    if (!this.progress.canAfford(COST)) {
      whisper(`Need ${COST.wood} wood · ${COST.stone} stone · ${COST.flowers} flowers.`);
      return;
    }
    if (document.pointerLockElement) document.exitPointerLock?.();
    getAudio()?.playUi();
    this.choosing = true;
    this.choiceIndex = 0;
    document.body.classList.add('choosing-build');
    if (this.overlay) {
      this.overlay.classList.add('show');
      this.overlay.style.display = 'grid';
      this.overlay.style.pointerEvents = 'auto';
    }
    this.focusPlotCamera();
    this.renderLabels();
    void this.refreshPreview();
    whisper(
      document.body.classList.contains('touch-play') || document.body.classList.contains('embedded')
        ? 'Swipe shops → pick one, then tap Open shop.'
        : 'Pick Bakery / Florist / Bookshop — then click Build shop (or Enter).',
    );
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
    // South of the plot looking north — preview sits in the open sky above the sheet
    this.camera.setShot(
      [this.plot.x, 5.2, this.plot.z + 10.5],
      [this.plot.x, 1.1, this.plot.z - 0.5],
      { fov: 44 },
    );
  }

  private unfocusPlotCamera() {
    if (!this.camera) return;
    this.camera.endCinematic(this.camRestore ?? undefined);
    this.camRestore = null;
  }

  private renderLabels() {
    if (!this.overlay) return;
    const kicker = this.overlay.querySelector('#build-kicker');
    if (kicker) kicker.textContent = 'Town plot';
    const title = this.overlay.querySelector('#build-title');
    if (title) title.textContent = 'Open a Shop';
    const confirm = this.overlay.querySelector('#build-confirm');
    if (confirm) confirm.textContent = 'Open shop';

    SHOP_CHOICES.forEach((c, i) => {
      const btn = this.overlay?.querySelector(`[data-choice="${i}"]`) as HTMLElement | null;
      if (!btn) return;
      btn.style.display = '';
      const name = btn.querySelector('.name');
      const tag = btn.querySelector('.tag');
      if (name) name.textContent = c.title;
      if (tag) tag.textContent = c.tag;
      btn.classList.toggle('active', i === this.choiceIndex);
    });
    this.overlay.querySelectorAll('[data-choice]').forEach((el) => {
      const btn = el as HTMLElement;
      const i = Number(btn.dataset.choice);
      if (!SHOP_CHOICES[i]) btn.style.display = 'none';
    });
    const blurb = this.overlay.querySelector('#build-blurb');
    if (blurb) blurb.textContent = SHOP_CHOICES[this.choiceIndex]?.blurb ?? '';

    const cost = this.overlay.querySelector('#build-cost');
    if (cost) {
      const d = this.progress.data;
      cost.innerHTML = `
        <span class="chip">Wood <strong>${COST.wood}</strong> <em style="opacity:.5">/ ${d.wood}</em></span>
        <span class="chip">Stone <strong>${COST.stone}</strong> <em style="opacity:.5">/ ${d.stone}</em></span>
        <span class="chip">Flowers <strong>${COST.flowers}</strong> <em style="opacity:.5">/ ${d.flowers}</em></span>
      `;
    }
  }

  private async refreshPreview() {
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
    const style = SHOP_CHOICES[this.choiceIndex].id;
    this.preview = await dressShopExterior(this.lib, this.root, style, this.plot.x, this.plot.z, true, this.app);
  }

  private async confirm() {
    const style = SHOP_CHOICES[this.choiceIndex].id;
    if (!this.progress.spend(COST)) return;
    const it = this.interacts.items.find((x) => x.id === 'shop_build');
    if (it) it.consumed = true;
    const look = this.interacts.items.find((x) => x.id === 'shop_look');
    if (look) look.consumed = true;
    const stall = this.root.findByName('EmptyShopStall');
    if (stall) stall.enabled = false;
    const beam = this.root.findByName('ShopBuildBeam');
    if (beam) beam.destroy();
    const mote = this.root.findByName('ShopBuildMote');
    if (mote) mote.destroy();
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
    this.closeChooser();
    getAudio()?.playBell(0.45);
    await this.spawnShop(style, true);
    this.progress.setShop(style);
    this.onShopOpened?.(style);
    whisper(shopOpenWhisper(style));
  }

  private async spawnShop(style: ShopStyle, animate: boolean) {
    this.shopStyle = style;
    const lite = isLitePlay();
    const { w: widthCells, d: depthCells } = shopFootprint(style);
    const origin: [number, number, number] = [
      this.plot.x - ((widthCells - 1) * CELL) / 2,
      this.gy(this.plot.x, this.plot.z),
      this.plot.z - 3,
    ];

    await buildModularHouse(
      this.lib,
      this.root,
      {
        name: `TownShop_${style}`,
        origin,
        widthCells,
        depthCells,
        style: style === 'bookshop' || style === 'restaurant' ? 'brick' : 'plaster',
        doorSide: 'south',
        fancy: true,
        shopfront: style === 'flower' || style === 'cafe' || style === 'toystore',
        enterable: true,
        bare: true,
        doorStartOpen: true,
      },
      this.collisions,
      this.interacts,
      this.houses,
    );
    await nextFrame();

    const house = this.root.findByName(`TownShop_${style}`) as Entity | null;
    if (house) {
      try {
        paintShopBuilding(house, style, widthCells, depthCells);
      } catch (err) {
        console.warn('[ShopPlot] paint shop failed', err);
      }
      try {
        hangCuteShopSign(this.app, house, style, widthCells);
      } catch (err) {
        console.warn('[ShopPlot] hanging sign failed', err);
      }
    }
    await nextFrame();

    try {
      this.shopRoot = await dressShopExterior(this.lib, this.root, style, this.plot.x, this.plot.z, false);
    } catch (err) {
      console.warn('[ShopPlot] exterior dress failed', err);
    }
    if (animate && this.shopRoot && !lite) {
      this.shopRoot.setLocalScale(0.15, 0.15, 0.15);
      await tweenScale(this.app, this.shopRoot, 1, 0.75);
    }

    try {
      await this.furnishInterior(style, widthCells, depthCells);
    } catch (err) {
      console.warn('[ShopPlot] furnish failed', err);
    }
    // Capsule “customers” looked broken and hitch phones — skip NPCs; keep restock + passive coins
    this.registerShopKeep(style, origin, widthCells);
  }

  private async furnishInterior(style: ShopStyle, widthCells: number, depthCells: number) {
    const house = this.root.findByName(`TownShop_${style}`) as Entity | null;
    if (!house) return;
    const lite = isLitePlay();
    const FS = 0.16;
    const midX = Math.floor(widthCells / 2) * CELL;
    const innerZ = (depthCells - 1) * CELL;

    const place = async (url: string, name: string, local: [number, number, number], rot = 0, sc = 1) => {
      const ent = await this.lib.spawn(url, `ShopInt_${name}`, [0, 0, 0], {
        parent: house,
        rotationY: rot,
        scale: FS * sc,
      });
      if (ent) ent.setLocalPosition(local[0], local[1], local[2]);
      if (lite) await nextFrame();
      return ent;
    };

    // Point lights inside shops freeze phones — skip on lite
    if (!lite) {
      const lamp = new Entity('ShopInteriorLamp');
      lamp.addComponent('light', {
        type: 'point',
        color:
          style === 'flower' || style === 'cafe'
            ? new Color(0.8, 1, 0.75)
            : style === 'restaurant'
              ? new Color(1, 0.65, 0.4)
              : style === 'toystore'
                ? new Color(1, 0.9, 0.55)
                : new Color(1, 0.78, 0.5),
        intensity: 1.05,
        range: 9,
        castShadows: false,
      });
      lamp.setLocalPosition(midX, 2.3, innerZ * 0.45);
      house.addChild(lamp);
    }

    await place(F('rugRectangle'), 'Rug', [midX, 0.02, innerZ * 0.45], 0, 1.15);

    if (style === 'bakery') {
      await place(F('table'), 'Counter', [midX, 0, 2.2], 0, 1.25);
      await place(V('Prop_Crate'), 'LoafA', [midX + 0.5, 0, 1.7], 10, 0.4 / FS);
      await place(V('Prop_Crate'), 'Cakes', [midX - 0.55, 0, 1.65], -12, 0.42 / FS);
      await place(V('Prop_Crate'), 'Pastries', [midX + 1.1, 0.35, 1.85], 5, 0.32 / FS);
      await place(F('tableCloth'), 'Display', [midX + 1.6, 0, 2.0], 15, 0.95);
      await place(F('cabinetBed'), 'OvenCab', [1.1, 0, innerZ - 0.4], 180, 1.05);
      await place(F('chair'), 'StoolA', [midX + 1.4, 0, 3.1], -20, 1);
      await place(F('chair'), 'StoolB', [midX - 1.2, 0, 3.0], 25, 1);
      await place(F('pottedPlant'), 'Herb', [(widthCells - 1) * CELL - 0.5, 0, 1.4], 0, 0.9);
    } else if (style === 'flower') {
      dressFloristInterior(house, widthCells, depthCells);
      const deep = Math.max(innerZ - 1.2, 5.5);
      await place(F('table'), 'CounterWood', [midX, 0, 5.2], 0, 1.1);
      await place(F('pottedPlant'), 'GP1', [1.4, 0, 4.8], 0, 0.75);
      await place(F('pottedPlant'), 'GP2', [(widthCells - 1) * CELL - 0.6, 0, 4.9], 15, 0.7);
      await place(N('Flower_3_Group'), 'BloomA', [1.5, 0, deep], 0, 0.35 / FS);
      await place(N('Flower_4_Group'), 'BloomB', [(widthCells - 1) * CELL - 1.0, 0, deep], 25, 0.32 / FS);
      await place(F('bench'), 'Bench', [midX, 0, Math.min(innerZ - 2.0, 7.0)], 0, 0.95);
    } else if (style === 'bookshop') {
      dressBookshopInterior(house, widthCells, depthCells);
      await place(F('desk'), 'Desk', [midX + 1.2, 0, 1.7], 180, 1);
      await place(F('chairRounded'), 'DeskChair', [midX + 1.4, 0, 2.4], 0, 1);
      await place(F('loungeChair'), 'Corner', [midX - 1.4, 0, innerZ - 2.0], -35, 1);
      await place(F('lampRoundFloor'), 'ReadL', [midX - 0.5, 0, innerZ - 2.4], 0, 1);
      await place(F('books'), 'StackA', [midX + 0.5, 0, 1.5], 15, 0.95);
      await place(F('books'), 'StackB', [midX + 0.9, 0.3, 1.45], -8, 0.9);
    } else if (style === 'restaurant') {
      dressRestaurantInterior(house, widthCells, depthCells);
      await place(F('table'), 'Service', [midX, 0, 2.0], 0, 1.2);
      await place(F('tableCloth'), 'SetA', [midX - 1.6, 0, 3.4], 0, 0.95);
      await place(F('chair'), 'CA', [midX - 1.6, 0, 4.1], 180, 1);
      await place(F('chair'), 'CB', [midX - 1.6, 0, 2.7], 0, 1);
      await place(F('tableCloth'), 'SetB', [midX + 1.6, 0, 3.6], 10, 0.95);
      await place(F('chair'), 'CC', [midX + 1.6, 0, 4.3], 180, 1);
      await place(F('chair'), 'CD', [midX + 1.6, 0, 2.9], 0, 1);
      await place(F('cabinetBed'), 'Kitchen', [1.0, 0, innerZ - 0.4], 180, 1.05);
      await place(P('lantern'), 'DinL', [midX + 2.2, 0, 2.2], 0, 0.55 / FS);
    } else if (style === 'cafe') {
      dressCafeInterior(house, widthCells, depthCells);
      await place(F('table'), 'Bar', [midX, 0, 2.1], 0, 1.15);
      await place(F('chair'), 'S1', [midX + 1.2, 0, 2.9], -20, 1);
      await place(F('chair'), 'S2', [midX - 1.1, 0, 2.85], 18, 1);
      await place(F('tableRound'), 'Corner', [midX + 1.5, 0, innerZ - 1.6], 0, 0.9);
      await place(F('chairRounded'), 'CornerC', [midX + 1.9, 0, innerZ - 1.0], 200, 1);
      await place(F('pottedPlant'), 'Herb', [0.8, 0, 1.5], 0, 0.85);
    } else if (style === 'toystore') {
      dressToyShopInterior(house, widthCells, depthCells);
      await place(F('table'), 'Counter', [midX, 0, 2.0], 0, 1.1);
      await place(V('Prop_Crate'), 'ToysA', [midX + 1.1, 0, 1.6], 12, 0.42 / FS);
      await place(V('Prop_Crate'), 'ToysB', [midX - 1.0, 0, 1.55], -10, 0.4 / FS);
      await place(F('cabinetBed'), 'Shelves', [1.0, 0, innerZ - 0.35], 180, 1);
      await place(F('bench'), 'Play', [midX, 0, innerZ - 1.8], 0, 0.95);
    } else {
      dressGeneralInterior(house, widthCells, depthCells);
      await place(F('table'), 'Counter', [midX, 0, 2.1], 0, 1.2);
      await place(V('Prop_Crate'), 'GoodsA', [midX + 1.2, 0, 1.55], 8, 0.45 / FS);
      await place(V('Prop_Crate'), 'GoodsB', [midX - 1.1, 0, 1.6], -14, 0.42 / FS);
      await place(V('Prop_Crate'), 'GoodsC', [1.2, 0, innerZ - 1.2], 20, 0.4 / FS);
      await place(F('cabinetBed'), 'Stock', [(widthCells - 1) * CELL - 0.8, 0, innerZ - 0.4], 180, 1);
      await place(F('pottedPlant'), 'Plant', [0.7, 0, 1.4], 0, 0.8);
    }

    // Shop worker behind the counter
    if (!isLitePlay() || style === 'bakery') {
      try {
        const worker = await createVillager(
          this.app,
          `ShopWorker_${style}`,
          style === 'bakery' || style === 'cafe' ? 0 : style === 'flower' || style === 'toystore' ? 1 : 2,
        );
        worker.setLocalPosition(midX + 0.2, 0, 2.55);
        worker.setLocalEulerAngles(0, 180, 0);
        house.addChild(worker);
      } catch {
        /* skip worker */
      }
    }
  }

  /** Restock interact + soft sales — no walking NPC meshes. */
  private registerShopKeep(
    style: ShopStyle,
    origin: [number, number, number],
    widthCells: number,
  ) {
    const midX = Math.floor(widthCells / 2) * CELL;
    this.waypoints = [];
    this.customers = [];

    this.interacts.add({
      id: 'shop_restock',
      kind: 'use',
      prompt: 'Restock shelf',
      position: { x: origin[0] + midX, y: 1, z: origin[2] + 2.2 },
      radius: 2.2,
      once: false,
      onActivate: () => {
        if (style === 'flower' && this.progress.canAfford({ flowers: 1 })) {
          this.progress.spend({ flowers: 1 });
          this.progress.addCoins(1);
          whisper('Shelves filled. A quiet sale for the shop.');
        } else {
          whisper(
            style === 'bakery'
              ? 'Warm loaves line the counter.'
              : style === 'flower'
                ? 'Buckets of blooms wait by the door.'
                : style === 'bookshop'
                  ? 'Quiet shelves. Soft light on the pages.'
                  : style === 'restaurant'
                    ? 'Tables set. Soup simmering in the back.'
                    : style === 'cafe'
                      ? 'Cups warm. Soft chatter at the bar.'
                      : style === 'toystore'
                        ? 'Toys stacked neat on the shelf.'
                        : 'Crates restocked. Ready for the day.',
          );
        }
      },
    });
  }

  update(dt: number) {
    // Passive shop income — silent (no constant bottom whisper spam)
    if (!this.shopStyle) return;
    this.coinTimer += dt;
    if (this.coinTimer > 22) {
      this.coinTimer = 0;
      this.progress.addCoins(5);
    }
  }
}

function softBuildBeam() {
  const m = new StandardMaterial();
  m.diffuse = new Color(1, 0.85, 0.5);
  m.emissive = new Color(0.55, 0.4, 0.15);
  m.opacity = 0.32;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.update();
  return m;
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.shininess = 14;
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
