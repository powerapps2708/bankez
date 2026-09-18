import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import { AssetLibrary, N, P } from './AssetLibrary';
import type { CollisionWorld } from './CollisionWorld';
import type { InteractSystem } from '../interact/InteractSystem';
import { addRiverSurface, createRiverMaterial } from './RiverWater';

export type LandmarkKit = {
  millRoot: Entity;
  millWheel: Entity;
  bellTower: Entity;
  bell: Entity;
  /** World positions for cinematic setShot look-ats */
  shots: {
    bellLook: [number, number, number];
    bellEye: [number, number, number];
    millLook: [number, number, number];
    millEye: [number, number, number];
    villageEye: [number, number, number];
    villageLook: [number, number, number];
  };
};

/**
 * Unmissable landmarks in open space — bell on the road, mill on the river bend.
 */
export async function buildStoryLandmarks(
  lib: AssetLibrary,
  root: Entity,
  app: Application,
  collisions: CollisionWorld,
  interacts: InteractSystem,
): Promise<LandmarkKit> {
  // ——— Giant village bell in OPEN plaza (south of square, north of spawn) ———
  // Spawn ~z=18, square ~z=-10 → bell at z=4 on the main road
  const bellX = 0;
  const bellZ = 4;

  const bellTower = new Entity('BellTower');
  bellTower.setPosition(bellX, 0, bellZ);
  root.addChild(bellTower);

  // Stone plinth
  const plinth = new Entity('BellPlinth');
  plinth.addComponent('render', { type: 'box' });
  plinth.setLocalScale(2.4, 0.45, 2.4);
  plinth.setLocalPosition(0, 0.22, 0);
  const stone = new StandardMaterial();
  stone.diffuse = new Color(0.45, 0.44, 0.42);
  stone.update();
  apply(plinth, stone);
  bellTower.addChild(plinth);

  // Wooden post
  const post = new Entity('BellPost');
  post.addComponent('render', { type: 'cylinder' });
  post.setLocalScale(0.35, 5.2, 0.35);
  post.setLocalPosition(0, 2.8, 0);
  const wood = new StandardMaterial();
  wood.diffuse = new Color(0.38, 0.24, 0.14);
  wood.update();
  apply(post, wood);
  bellTower.addChild(post);

  // Crossbeam
  const beam = new Entity('BellBeam');
  beam.addComponent('render', { type: 'box' });
  beam.setLocalScale(2.8, 0.28, 0.28);
  beam.setLocalPosition(0, 5.3, 0);
  apply(beam, wood);
  bellTower.addChild(beam);

  // Small roof cap
  const roof = new Entity('BellRoof');
  roof.addComponent('render', { type: 'cone' });
  roof.setLocalScale(2.2, 1.1, 2.2);
  roof.setLocalPosition(0, 6.2, 0);
  const tile = new StandardMaterial();
  tile.diffuse = new Color(0.72, 0.32, 0.18);
  tile.update();
  apply(roof, tile);
  bellTower.addChild(roof);

  const bronze = new StandardMaterial();
  bronze.diffuse = new Color(0.78, 0.58, 0.18);
  bronze.emissive = new Color(0.22, 0.14, 0.04);
  bronze.shininess = 80;
  bronze.update();

  const bellHang = new Entity('BellHang');
  bellHang.setLocalPosition(0, 5.0, 0);
  bellTower.addChild(bellHang);

  const bell = new Entity('VillageBell');
  bellHang.addChild(bell);

  // BIG bronze bell — impossible to miss
  const bellBody = new Entity('BellBody');
  bellBody.addComponent('render', { type: 'cone' });
  bellBody.setLocalScale(1.6, 1.9, 1.6);
  bellBody.setLocalPosition(0, -1.1, 0);
  bellBody.setLocalEulerAngles(180, 0, 0);
  apply(bellBody, bronze);
  bell.addChild(bellBody);

  const bellLip = new Entity('BellLip');
  bellLip.addComponent('render', { type: 'cylinder' });
  bellLip.setLocalScale(1.85, 0.18, 1.85);
  bellLip.setLocalPosition(0, -1.95, 0);
  apply(bellLip, bronze);
  bell.addChild(bellLip);

  const clapper = new Entity('Clapper');
  clapper.addComponent('render', { type: 'sphere' });
  clapper.setLocalScale(0.35, 0.35, 0.35);
  clapper.setLocalPosition(0, -2.15, 0);
  apply(clapper, bronze);
  bell.addChild(clapper);

  collisions.addBox('bell_tower', bellX, bellZ, 1.1, 1.1);

  // ——— Village river arm (crosses the road west of square — always visible) ———
  const riverMat = createRiverMaterial(app);
  const villageRiver: Array<[number, number]> = [
    [-28, 8],
    [-20, 2],
    [-14, -6],
    [-12, -16],
    [-14, -26],
    [-16, -34],
  ];
  for (let i = 0; i < villageRiver.length - 1; i++) {
    const [x0, z0] = villageRiver[i];
    const [x1, z1] = villageRiver[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;
    const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
    const width = 9 + Math.sin(i) * 1.2;
    addRiverSurface(root, `VillageRiver_${i}`, midX, 0.08, midZ, width, len + 2.5, ry, riverMat);

    const bed = new Entity(`VillageRiverBed_${i}`);
    bed.addComponent('render', { type: 'box' });
    bed.setLocalScale(width + 2, 0.3, len + 2.5);
    bed.setPosition(midX, -0.2, midZ);
    bed.setEulerAngles(0, ry, 0);
    const bedMat = new StandardMaterial();
    bedMat.diffuse = new Color(0.2, 0.16, 0.1);
    bedMat.update();
    apply(bed, bedMat);
    root.addChild(bed);
  }

  // ——— Watermill at river bend — huge ———
  const millX = -16;
  const millZ = -34;

  const millRoot = new Entity('Watermill');
  millRoot.setPosition(millX, 0, millZ);
  millRoot.setEulerAngles(0, 35, 0);
  root.addChild(millRoot);

  await lib.spawn(P('watermill-wide'), 'MillBuilding', [0, 0, 0], {
    parent: millRoot,
    scale: 5.5,
  });
  await lib.spawn(P('watermill'), 'MillTower', [2.2, 0, -1.5], {
    parent: millRoot,
    scale: 4.8,
    rotationY: -20,
  });

  const millWheel = new Entity('MillWheel');
  millWheel.setLocalPosition(-4.2, 3.2, 1.0);
  millRoot.addChild(millWheel);

  const rim = new Entity('WheelRim');
  rim.addComponent('render', { type: 'cylinder' });
  rim.setLocalScale(5.5, 0.45, 5.5);
  rim.setLocalEulerAngles(0, 0, 90);
  apply(rim, wood);
  millWheel.addChild(rim);
  for (let i = 0; i < 10; i++) {
    const spoke = new Entity(`Spoke_${i}`);
    spoke.addComponent('render', { type: 'box' });
    spoke.setLocalScale(0.22, 5.0, 0.14);
    spoke.setLocalEulerAngles(0, 0, i * 18);
    apply(spoke, wood);
    millWheel.addChild(spoke);
  }

  (millWheel as Entity & { _spinSpeed?: number })._spinSpeed = 50;
  app.on('update', (dt: number) => {
    const speed = (millWheel as Entity & { _spinSpeed?: number })._spinSpeed ?? 0;
    if (speed <= 0.01) return;
    const e = millWheel.getLocalEulerAngles();
    millWheel.setLocalEulerAngles(e.x + speed * dt, e.y, e.z);
  });

  collisions.addBox('watermill', millX, millZ, 4, 4);

  for (let t = 0; t < 8; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `MillPathMark_${t}`, [-2 - t * 1.6, 0.02, -8 - t * 2.8], {
      parent: root,
      scale: 1.25,
      rotationY: 15 + t * 5,
    });
  }

  interacts.add({
    id: 'bell_tower_look',
    kind: 'inspect',
    prompt: 'Look — Village bell',
    position: { x: bellX, y: 1, z: bellZ },
    radius: 3.5,
    onActivate: () => undefined,
  });
  interacts.add({
    id: 'watermill_look',
    kind: 'inspect',
    prompt: 'Look — Watermill',
    position: { x: millX + 3, y: 1, z: millZ + 2 },
    radius: 4.5,
    onActivate: () => undefined,
  });

  return {
    millRoot,
    millWheel,
    bellTower,
    bell,
    shots: {
      // Eye south of bell, looking at bronze bell mid-air
      bellEye: [bellX + 0.5, 4.2, bellZ + 9],
      bellLook: [bellX, 3.8, bellZ],
      millEye: [millX + 14, 7, millZ + 10],
      millLook: [millX - 2, 3.5, millZ],
      villageEye: [2, 9, 16],
      villageLook: [0, 2, 0],
    },
  };
}

export function setMillWheelSpeed(wheel: Entity, speed: number) {
  (wheel as Entity & { _spinSpeed?: number })._spinSpeed = speed;
}

export function swingBell(app: Application, bell: Entity, seconds = 2.2) {
  let t = 0;
  const tick = (dt: number) => {
    t += dt;
    const ang = Math.sin(t * 11) * 28 * Math.exp(-t * 1.1);
    bell.setLocalEulerAngles(0, 0, ang);
    if (t >= seconds) {
      bell.setLocalEulerAngles(0, 0, 0);
      app.off('update', tick);
    }
  };
  app.on('update', tick);
}

function apply(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}
