import { Color, Entity, StandardMaterial } from 'playcanvas';
import { AssetLibrary, V } from './AssetLibrary';
import type { CollisionWorld } from './CollisionWorld';
import type { InteractSystem } from '../interact/InteractSystem';
import { furnishHouseInterior } from './HouseInterior';
import type { HouseZones } from './HouseZones';
import { setShadowCasting } from './loadGlb';

export type HouseStyle = 'plaster' | 'brick';

export type HouseSpec = {
  name: string;
  origin: [number, number, number];
  widthCells: number;
  depthCells: number;
  style?: HouseStyle;
  doorSide?: 'south' | 'north' | 'east' | 'west';
  rotationY?: number;
  fancy?: boolean;
  abandoned?: boolean;
  shopfront?: boolean;
  /** Register solid wall collision (default true). */
  collide?: boolean;
  /** Door can open / enter (default true for plaster cottages). */
  enterable?: boolean;
  /** Skip auto furniture (default false). */
  bare?: boolean;
  /** Start with the door swung open (shops / public buildings). */
  doorStartOpen?: boolean;
};

export const CELL = 2;

export async function buildModularHouse(
  lib: AssetLibrary,
  parent: Entity,
  spec: HouseSpec,
  collisions?: CollisionWorld,
  interacts?: InteractSystem,
  houses?: HouseZones,
) {
  return buildFullHouse(lib, parent, spec, collisions, interacts, houses);
}

async function buildFullHouse(
  lib: AssetLibrary,
  parent: Entity,
  spec: HouseSpec,
  collisions?: CollisionWorld,
  interacts?: InteractSystem,
  houses?: HouseZones,
) {
  const root = new Entity(spec.name);
  root.setPosition(spec.origin[0], spec.origin[1], spec.origin[2]);
  if (spec.rotationY) root.setEulerAngles(0, spec.rotationY, 0);
  parent.addChild(root);

  const style = spec.style ?? 'plaster';
  const doorSide = spec.doorSide ?? 'south';
  const w = spec.widthCells;
  const d = spec.depthCells;
  const collide = spec.collide !== false;
  const enterable = spec.enterable !== false;

  const wallStraight = style === 'brick' ? V('Wall_UnevenBrick_Straight') : V('Wall_Plaster_Straight');
  const wallWindow =
    style === 'brick' ? V('Wall_UnevenBrick_Window_Wide_Round') : V('Wall_Plaster_Window_Wide_Round');
  const wallDoor = style === 'brick' ? V('Wall_UnevenBrick_Door_Round') : V('Wall_Plaster_Door_Round');
  const corner = style === 'brick' ? V('Corner_Exterior_Brick') : V('Corner_Exterior_Wood');

  const cx = ((w - 1) * CELL) / 2;
  const cz = ((d - 1) * CELL) / 2;

  const floor = new Entity(`${spec.name}_Floor`);
  floor.addComponent('render', { type: 'box' });
  const floorW = w * CELL + 0.35;
  const floorD = d * CELL + 0.35;
  floor.setLocalScale(floorW, 0.06, floorD);
  floor.setLocalPosition(cx, 0.02, cz);
  const floorMat = new StandardMaterial();
  floorMat.diffuse = style === 'brick' ? new Color(0.42, 0.38, 0.34) : new Color(0.36, 0.26, 0.16);
  floorMat.specular = new Color(0.15, 0.12, 0.1);
  floorMat.shininess = 28;
  floorMat.update();
  if (floor.render?.meshInstances[0]) floor.render.meshInstances[0].material = floorMat;
  root.addChild(floor);

  const ceiling = new Entity(`${spec.name}_Ceiling`);
  ceiling.addComponent('render', { type: 'box' });
  ceiling.setLocalScale(floorW - 0.15, 0.08, floorD - 0.15);
  ceiling.setLocalPosition(cx, 2.95, cz);
  const ceilMat = new StandardMaterial();
  ceilMat.diffuse = new Color(0.32, 0.24, 0.16);
  ceilMat.specular = new Color(0.1, 0.08, 0.06);
  ceilMat.shininess = 20;
  ceilMat.update();
  if (ceiling.render?.meshInstances[0]) ceiling.render.meshInstances[0].material = ceilMat;
  root.addChild(ceiling);

  const doorCellX = Math.floor(w / 2);
  const doorCellZ = Math.floor(d / 2);

  for (let x = 0; x < w; x++) {
    const isDoorSouth = doorSide === 'south' && x === doorCellX;
    const isDoorNorth = doorSide === 'north' && x === doorCellX;
    const southUrl = isDoorSouth ? wallDoor : x % 2 === 0 ? wallWindow : wallStraight;
    const northUrl = isDoorNorth ? wallDoor : x % 2 === 1 ? wallWindow : wallStraight;
    await lib.spawn(southUrl, `${spec.name}_ws_${x}`, [x * CELL, 0, -1], { parent: root, rotationY: 0 });
    await lib.spawn(northUrl, `${spec.name}_wn_${x}`, [x * CELL, 0, (d - 1) * CELL + 1], {
      parent: root,
      rotationY: 180,
    });

    if (collide && collisions) {
      const wx = spec.origin[0] + x * CELL;
      if (!isDoorSouth) collisions.addBox(`${spec.name}_col_s_${x}`, wx, spec.origin[2] - 1, 0.95, 0.35);
      if (!isDoorNorth) {
        collisions.addBox(`${spec.name}_col_n_${x}`, wx, spec.origin[2] + (d - 1) * CELL + 1, 0.95, 0.35);
      }
    }
  }

  for (let z = 0; z < d; z++) {
    const isDoorWest = doorSide === 'west' && z === doorCellZ;
    const isDoorEast = doorSide === 'east' && z === doorCellZ;
    const westUrl = isDoorWest ? wallDoor : z % 2 === 0 ? wallWindow : wallStraight;
    const eastUrl = isDoorEast ? wallDoor : z % 2 === 1 ? wallWindow : wallStraight;
    await lib.spawn(westUrl, `${spec.name}_ww_${z}`, [-1, 0, z * CELL], { parent: root, rotationY: 90 });
    await lib.spawn(eastUrl, `${spec.name}_we_${z}`, [(w - 1) * CELL + 1, 0, z * CELL], {
      parent: root,
      rotationY: -90,
    });

    if (collide && collisions) {
      const wz = spec.origin[2] + z * CELL;
      if (!isDoorWest) collisions.addBox(`${spec.name}_col_w_${z}`, spec.origin[0] - 1, wz, 0.35, 0.95);
      if (!isDoorEast) {
        collisions.addBox(`${spec.name}_col_e_${z}`, spec.origin[0] + (w - 1) * CELL + 1, wz, 0.35, 0.95);
      }
    }
  }

  await lib.spawn(corner, `${spec.name}_c0`, [-1, 0, -1], { parent: root, rotationY: 0 });
  await lib.spawn(corner, `${spec.name}_c1`, [(w - 1) * CELL + 1, 0, -1], { parent: root, rotationY: -90 });
  await lib.spawn(corner, `${spec.name}_c2`, [-1, 0, (d - 1) * CELL + 1], { parent: root, rotationY: 90 });
  await lib.spawn(corner, `${spec.name}_c3`, [(w - 1) * CELL + 1, 0, (d - 1) * CELL + 1], {
    parent: root,
    rotationY: 180,
  });

  // Exterior-only shell (roof etc.) — disabled while player is inside
  const exterior = new Entity(`${spec.name}_Exterior`);
  root.addChild(exterior);

  const roofUrl =
    w >= 5 || d >= 5
      ? V('Roof_RoundTiles_6x8')
      : w >= 4 || d >= 4
        ? V('Roof_RoundTiles_6x8')
        : w >= 3
          ? V('Roof_RoundTiles_4x8')
          : V('Roof_RoundTiles_4x6');
  const roofScale = w >= 5 || d >= 5 ? 1.45 : w >= 4 || d >= 4 ? 1.25 : 1.1;
  const roofEnt = await lib.spawn(roofUrl, `${spec.name}_roof`, [cx, 3.2, cz], {
    parent: exterior,
    rotationY: w >= d ? 0 : 90,
    scale: roofScale,
  });
  // Soft terracotta / dusty rose — tames bright orange GLB roofs
  if (roofEnt) tintMeshes(roofEnt, 0.78, 0.48, 0.42);

  if (spec.fancy || spec.shopfront) {
    const dormer = await lib.spawn(V('Roof_Dormer_RoundTile'), `${spec.name}_dormer`, [cx, 3.4, cz - 0.4], {
      parent: exterior,
    });
    if (dormer) tintMeshes(dormer, 0.78, 0.48, 0.42);
    await lib.spawn(V('Prop_Chimney'), `${spec.name}_chimney`, [cx + 1.2, 3.25, cz + 0.8], {
      parent: exterior,
      scale: 1.15,
    });
  }

  if (spec.shopfront) {
    await lib.spawn(V('Overhang_Roof_Plaster'), `${spec.name}_awning`, [cx, 2.4, -1.6], {
      parent: exterior,
      scale: 1.25,
    });
  }

  const doorLocal = doorAnchor(w, d, doorSide);
  const doorEnt = await lib.spawn(V('Door_1_Round'), `${spec.name}_door`, doorLocal.pos, {
    parent: root,
    rotationY: doorLocal.rot,
  });
  await lib.spawn(V('DoorFrame_Round_Brick'), `${spec.name}_frame`, doorLocal.pos, {
    parent: root,
    rotationY: doorLocal.rot,
  });

  if (!spec.abandoned) {
    await lib.spawn(V('WindowShutters_Wide_Round_Open'), `${spec.name}_shutter`, [0, 1.4, -1.05], {
      parent: root,
    });
  }

  const doorWorld = localToWorld(spec.origin, doorLocal.pos);
  const doorColId = `${spec.name}_door_col`;
  const alongX = doorSide === 'south' || doorSide === 'north';
  // Thin door plate — thick 0.9 boxes trapped players exiting shops
  const doorHx = alongX ? 0.55 : 0.2;
  const doorHz = alongX ? 0.2 : 0.55;
  if (enterable && interacts && doorEnt) {
    let open = !!spec.doorStartOpen;
    if (open) {
      doorEnt.setLocalEulerAngles(0, doorLocal.rot + 95, 0);
      collisions?.removeById(doorColId);
    } else if (collide && collisions) {
      collisions.addBox(doorColId, doorWorld[0], doorWorld[2], doorHx, doorHz);
    }
    interacts.add({
      id: `${spec.name}_door`,
      kind: 'door',
      prompt: open ? 'Close door' : 'Open door',
      position: { x: doorWorld[0], y: 1, z: doorWorld[2] },
      radius: 2.8,
      entity: doorEnt,
      onActivate: () => {
        open = !open;
        if (open) {
          doorEnt.setLocalEulerAngles(0, doorLocal.rot + 95, 0);
          collisions?.removeById(doorColId);
          const promptItem = interacts.items.find((it) => it.id === `${spec.name}_door`);
          if (promptItem) promptItem.prompt = 'Close door';
        } else {
          doorEnt.setLocalEulerAngles(0, doorLocal.rot, 0);
          collisions?.removeById(doorColId);
          if (collisions) {
            collisions.addBox(doorColId, doorWorld[0], doorWorld[2], doorHx, doorHz);
          }
          const promptItem = interacts.items.find((it) => it.id === `${spec.name}_door`);
          if (promptItem) promptItem.prompt = 'Open door';
        }
      },
    });
  } else if (collide && collisions && enterable && !spec.doorStartOpen) {
    collisions.addBox(doorColId, doorWorld[0], doorWorld[2], doorHx, doorHz);
  }

  if (enterable && houses) {
    const pad = 0.55;
    // Include the door apron so sprinting through the doorway doesn't flicker indoor/outdoor.
    const doorExtra = 1.35;
    let minX = spec.origin[0] - pad;
    let maxX = spec.origin[0] + (w - 1) * CELL + pad;
    let minZ = spec.origin[2] - pad;
    let maxZ = spec.origin[2] + (d - 1) * CELL + pad;
    if (doorSide === 'south') minZ = spec.origin[2] - doorExtra;
    if (doorSide === 'north') maxZ = spec.origin[2] + (d - 1) * CELL + doorExtra;
    if (doorSide === 'west') minX = spec.origin[0] - doorExtra;
    if (doorSide === 'east') maxX = spec.origin[0] + (w - 1) * CELL + doorExtra;
    houses.add({
      id: spec.name,
      minX,
      maxX,
      minZ,
      maxZ,
      ceilingY: 2.85,
      exterior,
    });
  }

  if (!spec.bare) {
    await furnishHouseInterior(lib, root, spec, collisions, interacts);
  }

  // Soft contact shadows from buildings (receivers are terrain + props)
  setShadowCasting(root, true, true);

  return root;
}

function doorAnchor(w: number, d: number, side: NonNullable<HouseSpec['doorSide']>) {
  const midX = Math.floor(w / 2) * CELL;
  const midZ = Math.floor(d / 2) * CELL;
  switch (side) {
    case 'south':
      return { pos: [midX, 0, -1] as [number, number, number], rot: 0 };
    case 'north':
      return { pos: [midX, 0, (d - 1) * CELL + 1] as [number, number, number], rot: 180 };
    case 'west':
      return { pos: [-1, 0, midZ] as [number, number, number], rot: 90 };
    case 'east':
      return { pos: [(w - 1) * CELL + 1, 0, midZ] as [number, number, number], rot: -90 };
  }
}

function localToWorld(origin: [number, number, number], local: [number, number, number]): [number, number, number] {
  return [origin[0] + local[0], origin[1] + local[1], origin[2] + local[2]];
}

/** Multiply-tint GLB meshes toward a soft terracotta / dusty rose. */
function tintMeshes(ent: Entity, r: number, g: number, b: number) {
  const stack: Entity[] = [ent];
  while (stack.length) {
    const cur = stack.pop()!;
    const mis = cur.render?.meshInstances;
    if (mis) {
      for (const mi of mis) {
        const src = mi.material as StandardMaterial;
        const m = src.clone() as StandardMaterial;
        m.diffuse = new Color(r, g, b);
        m.update();
        mi.material = m;
      }
    }
    for (const c of cur.children) stack.push(c as Entity);
  }
}
