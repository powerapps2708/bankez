import { Color, Entity, StandardMaterial } from 'playcanvas';
import { isLitePlay } from '../perf/litePlay';
import { AssetLibrary, F, V } from './AssetLibrary';
import type { CollisionWorld } from './CollisionWorld';
import type { InteractSystem } from '../interact/InteractSystem';
import type { HouseSpec } from './ModularHouse';

const CELL = 2;
/** Kenney Furniture Kit is authored in large Blender units (~10×); shrink to meters. */
const FS = 0.16;

/**
 * Same cozy interior in every enterable house — bed, table, chairs, shelf, art.
 * Lite (phone): full furniture, no point lights.
 */
export async function furnishHouseInterior(
  lib: AssetLibrary,
  houseRoot: Entity,
  spec: HouseSpec,
  collisions?: CollisionWorld,
  interacts?: InteractSystem,
) {
  if (spec.enterable === false) return;

  const w = spec.widthCells;
  const d = spec.depthCells;
  const ox = spec.origin[0];
  const oz = spec.origin[2];
  const innerW = (w - 1) * CELL;
  const innerD = (d - 1) * CELL;
  const lite = isLitePlay();

  if (!lite) {
    const lamp = new Entity(`${spec.name}_InteriorLamp`);
    lamp.addComponent('light', {
      type: 'point',
      color: new Color(1, 0.78, 0.48),
      intensity: 1.05,
      range: Math.max(w, d) * CELL * 0.9,
      castShadows: false,
    });
    lamp.setLocalPosition(innerW / 2, 2.35, innerD / 2);
    houseRoot.addChild(lamp);

    const fill = new Entity(`${spec.name}_InteriorFill`);
    fill.addComponent('light', {
      type: 'point',
      color: new Color(0.55, 0.65, 0.75),
      intensity: 0.35,
      range: Math.max(w, d) * CELL,
      castShadows: false,
    });
    fill.setLocalPosition(innerW / 2, 1.5, innerD / 2);
    houseRoot.addChild(fill);
  }

  const place = async (
    url: string,
    name: string,
    local: [number, number, number],
    opts: { rotationY?: number; scale?: number; collide?: [number, number] } = {},
  ) => {
    const scale = (opts.scale ?? 1) * FS;
    const ent = await lib.spawn(url, `${spec.name}_${name}`, local, {
      parent: houseRoot,
      rotationY: opts.rotationY,
      scale,
    });
    if (ent && opts.collide && collisions) {
      collisions.addBox(
        `${spec.name}_${name}_col`,
        ox + local[0],
        oz + local[2],
        opts.collide[0],
        opts.collide[1],
      );
    }
    return ent;
  };

  const addBedSit = (
    bedLocal: [number, number, number],
    scaleMult: number,
    bedRotY: number,
    faceYaw: number,
    idSuffix: string,
  ) => {
    if (!interacts) return;
    const raw = { cx: -4.78, cy: 2.2, cz: 5.625 };
    const s = FS * scaleMult;
    const lx = raw.cx * s;
    const ly = raw.cy * s;
    const lz = raw.cz * s;
    const r = (bedRotY * Math.PI) / 180;
    const oxOff = lx * Math.cos(r) + lz * Math.sin(r);
    const ozOff = -lx * Math.sin(r) + lz * Math.cos(r);
    const sitLocalX = bedLocal[0] + oxOff;
    const sitLocalZ = bedLocal[2] + ozOff;
    interacts.add({
      id: `${spec.name}_${idSuffix}_sit`,
      kind: 'sit',
      prompt: 'Sit',
      position: { x: ox + sitLocalX, y: ly, z: oz + sitLocalZ },
      radius: 2.1,
      sitSpot: {
        x: ox + sitLocalX,
        y: Math.max(0.45, ly - 0.05),
        z: oz + sitLocalZ,
        yaw: faceYaw,
      },
      onActivate: () => {
        /* routed via sitSpot in main */
      },
    });
  };

  // Shared layout — scaled to room size with safe margins
  const bedLocal: [number, number, number] = [1.1, 0, Math.max(innerD - 1.1, CELL * 1.2)];
  await place(F('rugRectangle'), 'rug', [innerW / 2, 0.03, innerD / 2], {
    scale: 0.5,
    rotationY: 90,
  });

  await place(F('bedDouble'), 'bed', bedLocal, {
    scale: 1.35,
    collide: [0.9, 1.05],
  });
  addBedSit(bedLocal, 1.35, 0, 180, 'bed');

  await place(F('tableRound'), 'dining', [innerW * 0.55, 0, CELL * 0.95], {
    scale: 1.0,
    collide: [0.4, 0.4],
  });

  const pillowOff = mattressOffset(1.35, 0, -4.78, 2.55, 9.2);
  await place(F('pillow'), 'pillow', [bedLocal[0] + pillowOff.x, pillowOff.y, bedLocal[2] + pillowOff.z], {
    scale: 1.2,
  });

  await place(F('sideTableDrawers'), 'nightstand', [2.15, 0, bedLocal[2] + 0.35], {
    collide: [0.22, 0.22],
  });
  await place(F('lampRoundFloor'), 'lamp', [2.4, 0, bedLocal[2] - 0.35], { scale: 0.9 });

  await place(F('chairCushion'), 'chairA', [innerW * 0.55 - 0.6, 0, CELL * 0.95], {
    rotationY: 90,
    collide: [0.2, 0.2],
  });
  await place(F('chairCushion'), 'chairB', [innerW * 0.55 + 0.6, 0, CELL * 0.95], {
    rotationY: -90,
    collide: [0.2, 0.2],
  });

  await place(F('bookcaseOpen'), 'books', [innerW - 0.35, 0, CELL * 0.4], {
    rotationY: -90,
    collide: [0.26, 0.38],
  });
  await place(F('books'), 'bookStackA', [innerW - 0.55, 0.85, CELL * 0.55], {
    rotationY: -90,
    scale: 1.05,
  });
  await place(F('books'), 'bookStackB', [innerW - 0.55, 1.15, CELL * 0.75], {
    rotationY: -70,
    scale: 0.95,
  });
  await place(F('books'), 'bookStackC', [0.85, 0.02, CELL * 0.55], {
    rotationY: 20,
    scale: 1.0,
  });
  await place(F('bookcaseClosed'), 'books2', [0.4, 0, CELL * 1.5], {
    rotationY: 90,
    collide: [0.26, 0.38],
  });
  await place(F('desk'), 'desk', [0.65, 0, CELL * 0.4], {
    rotationY: 90,
    collide: [0.32, 0.5],
  });
  await place(F('chairRounded'), 'deskChair', [1.2, 0, CELL * 0.4], {
    rotationY: -90,
    collide: [0.2, 0.2],
  });

  if (innerW > 5 && innerD > 5) {
    await place(F('loungeChair'), 'lounge', [innerW * 0.7, 0, innerD * 0.42], {
      rotationY: -20,
      collide: [0.32, 0.32],
    });
  }

  await place(F('pottedPlant'), 'plant', [innerW - 0.5, 0, CELL * 1.35], { scale: 1.05 });
  await place(F('cabinetBed'), 'wardrobe', [innerW - 0.4, 0, bedLocal[2]], {
    rotationY: -90,
    collide: [0.26, 0.32],
  });

  addPainting(houseRoot, [CELL * 1.1, 1.55, -0.88], 0, new Color(0.55, 0.62, 0.72));
  addPainting(houseRoot, [CELL * 2.2, 1.5, -0.88], 0, new Color(0.7, 0.48, 0.32));
  if (innerD > 4) {
    addPainting(houseRoot, [-0.88, 1.5, CELL * 1.2], 90, new Color(0.42, 0.55, 0.4));
  }

  // Tiny crate only as a prop — never outdoor rocks/bricks
  await place(V('Prop_Crate'), 'crate', [innerW * 0.35, 0, innerD - 0.45], {
    scale: 0.55 / FS,
    rotationY: 15,
    collide: [0.22, 0.22],
  });
}

function mattressOffset(scaleMult: number, bedRotY: number, cx: number, cy: number, cz: number) {
  const s = FS * scaleMult;
  const lx = cx * s;
  const ly = cy * s;
  const lz = cz * s;
  const r = (bedRotY * Math.PI) / 180;
  return {
    x: lx * Math.cos(r) + lz * Math.sin(r),
    y: ly,
    z: -lx * Math.sin(r) + lz * Math.cos(r),
  };
}

function addPainting(
  parent: Entity,
  local: [number, number, number],
  rotY: number,
  art: Color,
  worn = false,
) {
  const root = new Entity('Painting');
  root.setLocalPosition(local[0], local[1], local[2]);
  root.setLocalEulerAngles(0, rotY, 0);
  parent.addChild(root);

  const frame = new Entity('Frame');
  frame.addComponent('render', { type: 'box' });
  frame.setLocalScale(0.85, 0.65, 0.06);
  const frameMat = new StandardMaterial();
  frameMat.diffuse = worn ? new Color(0.28, 0.22, 0.16) : new Color(0.42, 0.28, 0.14);
  frameMat.shininess = 40;
  frameMat.update();
  if (frame.render?.meshInstances[0]) frame.render.meshInstances[0].material = frameMat;
  root.addChild(frame);

  const canvas = new Entity('Canvas');
  canvas.addComponent('render', { type: 'box' });
  canvas.setLocalScale(0.7, 0.5, 0.02);
  canvas.setLocalPosition(0, 0, 0.035);
  const artMat = new StandardMaterial();
  artMat.diffuse = art;
  artMat.emissive = new Color(art.r * 0.12, art.g * 0.12, art.b * 0.12);
  artMat.shininess = 15;
  artMat.update();
  if (canvas.render?.meshInstances[0]) canvas.render.meshInstances[0].material = artMat;
  root.addChild(canvas);

  const stripe = new Entity('Stripe');
  stripe.addComponent('render', { type: 'box' });
  stripe.setLocalScale(0.62, 0.12, 0.015);
  stripe.setLocalPosition(0, -0.05, 0.045);
  const stripeMat = new StandardMaterial();
  stripeMat.diffuse = new Color(art.r * 0.7, art.g * 0.85, art.b * 0.65);
  stripeMat.update();
  if (stripe.render?.meshInstances[0]) stripe.render.meshInstances[0].material = stripeMat;
  root.addChild(stripe);
}
