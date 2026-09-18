import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { InteractSystem } from '../interact/InteractSystem';
import type { AssetLibrary } from './AssetLibrary';
import { F, N, P } from './AssetLibrary';
import { buildModularHouse, type HouseStyle } from './ModularHouse';
import type { CollisionWorld } from './CollisionWorld';
import type { HouseZones } from './HouseZones';

export type FairyPalette = {
  id: string;
  wall: [number, number, number];
  trim: [number, number, number];
  roof: [number, number, number];
  accent: [number, number, number];
  label: string;
};

/** Soft storybook cottages — pastel walls + colored A-frame roofs. */
export const FAIRY_PALETTES: FairyPalette[] = [
  { id: 'rose', wall: [0.94, 0.72, 0.78], trim: [0.6, 0.28, 0.38], roof: [0.7, 0.32, 0.4], accent: [0.95, 0.55, 0.7], label: 'Rose cottage' },
  { id: 'sky', wall: [0.7, 0.84, 0.96], trim: [0.25, 0.42, 0.62], roof: [0.28, 0.48, 0.78], accent: [0.55, 0.78, 0.98], label: 'Sky cottage' },
  { id: 'mint', wall: [0.7, 0.9, 0.76], trim: [0.2, 0.48, 0.32], roof: [0.22, 0.58, 0.38], accent: [0.55, 0.9, 0.65], label: 'Mint cottage' },
  { id: 'butter', wall: [0.97, 0.9, 0.62], trim: [0.62, 0.42, 0.18], roof: [0.78, 0.48, 0.18], accent: [0.98, 0.78, 0.35], label: 'Butter cottage' },
  { id: 'lilac', wall: [0.84, 0.74, 0.94], trim: [0.45, 0.3, 0.58], roof: [0.5, 0.35, 0.72], accent: [0.78, 0.58, 0.95], label: 'Lilac cottage' },
  { id: 'peach', wall: [0.98, 0.78, 0.65], trim: [0.68, 0.38, 0.25], roof: [0.82, 0.42, 0.28], accent: [1, 0.68, 0.48], label: 'Peach cottage' },
  { id: 'cream', wall: [0.97, 0.94, 0.88], trim: [0.5, 0.38, 0.26], roof: [0.42, 0.55, 0.4], accent: [0.88, 0.72, 0.45], label: 'Cream cottage' },
  { id: 'teal', wall: [0.55, 0.8, 0.8], trim: [0.15, 0.4, 0.42], roof: [0.12, 0.45, 0.48], accent: [0.4, 0.85, 0.85], label: 'Teal cottage' },
];

export type FairyHomeDef = {
  name: string;
  origin: [number, number, number];
  widthCells: number;
  depthCells: number;
  style: HouseStyle;
  doorSide: 'south' | 'north' | 'east' | 'west';
  palette: number;
  fancy?: boolean;
  spire?: boolean;
  garden?: 'flowers' | 'mushrooms' | 'hedge' | 'lanterns';
};

export async function dressFairyHouse(
  app: Application,
  lib: AssetLibrary,
  house: Entity,
  def: FairyHomeDef,
) {
  void app;
  const pal = FAIRY_PALETTES[def.palette % FAIRY_PALETTES.length]!;
  const w = def.widthCells;
  const d = def.depthCells;
  const cx = ((w - 1) * 2) / 2;
  const cz = ((d - 1) * 2) / 2;
  const fw = w * 2 + 0.55;
  const fd = d * 2 + 0.55;

  hideNamed(house, '_roof');
  hideNamed(house, '_dormer');
  tintSubtree(house, pal.wall, pal.trim);

  // Soft pastel body (slightly inset so it doesn't look like a solid brick)
  const wrap = new Entity('FairyWrap');
  wrap.addComponent('render', { type: 'box' });
  wrap.setLocalScale(fw, 2.2, fd);
  wrap.setLocalPosition(cx, 1.15, cz);
  applyMat(wrap, soft(pal.wall[0], pal.wall[1], pal.wall[2]));
  house.addChild(wrap);

  // Storybook A-frame roof
  for (const side of [-1, 1] as const) {
    const slope = new Entity(`FairySlope_${side}`);
    slope.addComponent('render', { type: 'box' });
    slope.setLocalScale(fw * 1.12, 0.2, fd * 0.78);
    slope.setLocalPosition(cx, 3.35, cz);
    slope.setLocalEulerAngles(0, 0, side * 30);
    applyMat(slope, soft(pal.roof[0], pal.roof[1], pal.roof[2]));
    house.addChild(slope);
  }
  const ridge = new Entity('FairyRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.22, 0.22, fd * 0.85);
  ridge.setLocalPosition(cx, 3.95, cz);
  applyMat(ridge, soft(pal.trim[0], pal.trim[1], pal.trim[2]));
  house.addChild(ridge);

  if (def.spire) {
    const tip = new Entity('FairyTip');
    tip.addComponent('render', { type: 'cone' });
    tip.setLocalScale(0.7, 1.1, 0.7);
    tip.setLocalPosition(cx, 4.7, cz);
    applyMat(tip, soft(pal.accent[0], pal.accent[1], pal.accent[2], true));
    house.addChild(tip);
  }

  // Colored chimney
  const chim = new Entity('FairyChimney');
  chim.addComponent('render', { type: 'box' });
  chim.setLocalScale(0.55, 1.3, 0.55);
  chim.setLocalPosition(cx + fw * 0.28, 4.2, cz + fd * 0.15);
  applyMat(chim, soft(pal.trim[0], pal.trim[1], pal.trim[2]));
  house.addChild(chim);

  // Door color plate
  const door = doorPad(w, d, def.doorSide);
  const doorAccent = new Entity('FairyDoor');
  doorAccent.addComponent('render', { type: 'box' });
  doorAccent.setLocalScale(door.sx, 2.15, door.sz);
  doorAccent.setLocalPosition(door.x, 1.1, door.z);
  applyMat(doorAccent, soft(pal.accent[0], pal.accent[1], pal.accent[2]));
  house.addChild(doorAccent);

  // Porch step
  const step = new Entity('FairyStep');
  step.addComponent('render', { type: 'box' });
  step.setLocalScale(door.sx * 1.4, 0.18, door.sz * 1.4 + 0.6);
  step.setLocalPosition(door.x + (def.doorSide === 'east' ? 0.4 : def.doorSide === 'west' ? -0.4 : 0), 0.1, door.z + (def.doorSide === 'south' ? -0.4 : def.doorSide === 'north' ? 0.4 : 0));
  applyMat(step, soft(0.45, 0.35, 0.25));
  house.addChild(step);

  // Yard ring
  const carpet = new Entity('FairyCarpet');
  carpet.addComponent('render', { type: 'cylinder' });
  carpet.setLocalScale(fw * 1.4, 0.035, fd * 1.4);
  carpet.setLocalPosition(cx, 0.02, cz);
  applyMat(carpet, soft(pal.wall[0] * 0.5, Math.min(1, pal.wall[1] * 0.65 + 0.28), pal.wall[2] * 0.45));
  house.addChild(carpet);

  const yard = new Entity('FairyYard');
  house.addChild(yard);
  const front = frontOffset(w, d, def.doorSide);
  if (def.garden === 'flowers' || !def.garden) {
    await lib.spawn(N('Flower_3_Group'), 'fy1', [front[0] - 1.3, 0, front[2]], { parent: yard, scale: 1.2 });
    await lib.spawn(N('Flower_4_Group'), 'fy2', [front[0] + 1.4, 0, front[2] + 0.3], { parent: yard, scale: 1.15 });
  } else if (def.garden === 'mushrooms') {
    await lib.spawn(N('Mushroom_Common'), 'fm1', [front[0] - 1.1, 0, front[2]], { parent: yard, scale: 1.6 });
    await lib.spawn(N('Fern_1'), 'fm2', [front[0] + 1.2, 0, front[2]], { parent: yard, scale: 1.2 });
  } else if (def.garden === 'hedge') {
    await lib.spawn(P('hedge'), 'fh1', [front[0], 0, front[2] + 0.4], {
      parent: yard,
      scale: 0.9,
      rotationY: def.doorSide === 'east' || def.doorSide === 'west' ? 0 : 90,
    });
  } else {
    await lib.spawn(P('lantern'), 'fl1', [front[0] + 1.5, 0, front[2]], { parent: yard, scale: 1.0 });
    await lib.spawn(F('bench'), 'fl2', [front[0] - 0.8, 0, front[2]], { parent: yard, scale: 0.13, rotationY: 12 });
  }
}

export async function buildFairyHome(
  app: Application,
  lib: AssetLibrary,
  parent: Entity,
  def: FairyHomeDef,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  houses: HouseZones,
) {
  await buildModularHouse(
    lib,
    parent,
    {
      name: def.name,
      origin: def.origin,
      widthCells: def.widthCells,
      depthCells: def.depthCells,
      style: def.style,
      doorSide: def.doorSide,
      fancy: def.fancy !== false,
      enterable: true,
    },
    collisions,
    interacts,
    houses,
  );
  const house = parent.findByName(def.name) as Entity | null;
  if (house) await dressFairyHouse(app, lib, house, def);
  return house;
}

function hideNamed(root: Entity, tip: string) {
  const stack: Entity[] = [root];
  while (stack.length) {
    const e = stack.pop()!;
    if (e.name.includes(tip)) e.enabled = false;
    for (const c of e.children) stack.push(c as Entity);
  }
}

function tintSubtree(root: Entity, wall: [number, number, number], trim: [number, number, number]) {
  const stack: Entity[] = [root];
  while (stack.length) {
    const e = stack.pop()!;
    const name = e.name.toLowerCase();
    const mis = e.render?.meshInstances;
    if (mis) {
      for (const mi of mis) {
        const mat = mi.material as StandardMaterial | undefined;
        if (!mat || typeof mat.clone !== 'function') continue;
        try {
          const m = mat.clone() as StandardMaterial;
          const isTrim = name.includes('corner') || name.includes('frame') || name.includes('chimney');
          m.diffuse = isTrim
            ? new Color(trim[0], trim[1], trim[2])
            : new Color(wall[0], wall[1], wall[2]);
          m.update();
          mi.material = m;
        } catch {
          /* ignore */
        }
      }
    }
    for (const c of e.children) stack.push(c as Entity);
  }
}

function doorPad(w: number, d: number, side: FairyHomeDef['doorSide']) {
  const midX = Math.floor(w / 2) * 2;
  const midZ = Math.floor(d / 2) * 2;
  switch (side) {
    case 'south':
      return { x: midX, z: -1.15, sx: 1.45, sz: 0.12 };
    case 'north':
      return { x: midX, z: (d - 1) * 2 + 1.15, sx: 1.45, sz: 0.12 };
    case 'west':
      return { x: -1.15, z: midZ, sx: 0.12, sz: 1.45 };
    case 'east':
      return { x: (w - 1) * 2 + 1.15, z: midZ, sx: 0.12, sz: 1.45 };
  }
}

function frontOffset(w: number, d: number, side: FairyHomeDef['doorSide']): [number, number, number] {
  const midX = Math.floor(w / 2) * 2;
  const midZ = Math.floor(d / 2) * 2;
  switch (side) {
    case 'south':
      return [midX, 0, -2.5];
    case 'north':
      return [midX, 0, (d - 1) * 2 + 2.5];
    case 'west':
      return [-2.5, 0, midZ];
    case 'east':
      return [(w - 1) * 2 + 2.5, 0, midZ];
  }
}

function soft(r: number, g: number, b: number, emissive = false) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  if (emissive) {
    m.emissive = new Color(r * 0.5, g * 0.5, b * 0.4);
    m.emissiveIntensity = 0.5;
  }
  m.useLighting = true;
  m.shininess = 20;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}
