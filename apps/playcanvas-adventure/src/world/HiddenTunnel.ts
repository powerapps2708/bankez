import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook } from '../detective/CaseNotebook';
import type { InteractSystem } from '../interact/InteractSystem';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { StoryDirector } from '../story/StoryDirector';

/** Underground tunnel + reservoir chamber under the mill. */
export function buildHiddenTunnel(opts: {
  app: Application;
  root: Entity;
  dialogue: DialogueManager;
  notebook: CaseNotebook;
  interacts: InteractSystem;
  collisions: CollisionWorld;
  story: StoryDirector;
  millX: number;
  millZ: number;
}) {
  const { root, dialogue, notebook, interacts, collisions, story, millX, millZ, app } = opts;
  const ox = millX - 2;
  const oz = millZ - 6;

  // Visible hatch with lantern glow
  const hatch = new Entity('TunnelHatch');
  hatch.addComponent('render', { type: 'box' });
  hatch.setLocalScale(2.6, 0.25, 2.6);
  hatch.setPosition(ox, 0.08, oz);
  const hatchMat = new StandardMaterial();
  hatchMat.diffuse = new Color(0.22, 0.16, 0.1);
  hatchMat.emissive = new Color(0.08, 0.05, 0.02);
  hatchMat.update();
  apply(hatch, hatchMat);
  root.addChild(hatch);

  const hatchLight = new Entity('HatchLight');
  hatchLight.addComponent('light', {
    type: 'point',
    color: new Color(1, 0.7, 0.35),
    intensity: 1.2,
    range: 6,
    castShadows: false,
  });
  hatchLight.setPosition(ox, 1.5, oz);
  root.addChild(hatchLight);

  const marker = new Entity('HatchMarker');
  marker.addComponent('render', { type: 'cylinder' });
  marker.setLocalScale(0.35, 0.08, 0.35);
  marker.setPosition(ox, 0.35, oz);
  const markMat = new StandardMaterial();
  markMat.diffuse = new Color(0.9, 0.75, 0.2);
  markMat.emissive = new Color(0.35, 0.25, 0.05);
  markMat.update();
  apply(marker, markMat);
  root.addChild(marker);
  let markT = 0;
  app.on('update', (dt: number) => {
    if (story.phase !== 'tunnel') {
      marker.enabled = false;
      return;
    }
    marker.enabled = true;
    markT += dt;
    marker.setPosition(ox, 0.35 + Math.sin(markT * 3) * 0.08, oz);
  });

  // Tunnel corridor
  const tunnelRoot = new Entity('HiddenTunnel');
  tunnelRoot.setPosition(ox, -3.5, oz - 10);
  root.addChild(tunnelRoot);

  const stone = new StandardMaterial();
  stone.diffuse = new Color(0.16, 0.18, 0.22);
  stone.update();

  const floor = new Entity('TunnelFloor');
  floor.addComponent('render', { type: 'box' });
  floor.setLocalScale(7, 0.35, 36);
  apply(floor, stone);
  tunnelRoot.addChild(floor);

  for (const side of [-1, 1] as const) {
    const wall = new Entity(`TunnelWall_${side}`);
    wall.addComponent('render', { type: 'box' });
    wall.setLocalScale(0.45, 3.6, 36);
    wall.setLocalPosition(side * 3.2, 1.8, 0);
    apply(wall, stone);
    tunnelRoot.addChild(wall);
  }
  const roof = new Entity('TunnelRoof');
  roof.addComponent('render', { type: 'box' });
  roof.setLocalScale(7, 0.35, 36);
  roof.setLocalPosition(0, 3.5, 0);
  apply(roof, stone);
  tunnelRoot.addChild(roof);

  for (let i = 0; i < 6; i++) {
    const lamp = new Entity(`TunnelLamp_${i}`);
    lamp.addComponent('light', {
      type: 'point',
      color: new Color(1, 0.7, 0.4),
      intensity: 0.9,
      range: 8,
      castShadows: false,
    });
    lamp.setLocalPosition((i % 2 === 0 ? -1.8 : 1.8), 2.6, -14 + i * 5);
    tunnelRoot.addChild(lamp);

    const crate = new Entity(`TunnelCrate_${i}`);
    crate.addComponent('render', { type: 'box' });
    crate.setLocalScale(0.9, 0.7, 0.9);
    crate.setLocalPosition((i % 2 === 0 ? 2.2 : -2.2), 0.4, -12 + i * 4.5);
    const crateMat = new StandardMaterial();
    crateMat.diffuse = new Color(0.4, 0.28, 0.16);
    crateMat.update();
    apply(crate, crateMat);
    tunnelRoot.addChild(crate);
  }

  // Reservoir chamber at far end
  const reservoir = new Entity('Reservoir');
  reservoir.setLocalPosition(0, 0, -22);
  tunnelRoot.addChild(reservoir);

  const chamberFloor = new Entity('ResFloor');
  chamberFloor.addComponent('render', { type: 'box' });
  chamberFloor.setLocalScale(18, 0.4, 16);
  apply(chamberFloor, stone);
  reservoir.addChild(chamberFloor);

  const pool = new Entity('ResPool');
  pool.addComponent('render', { type: 'box' });
  pool.setLocalScale(12, 0.5, 10);
  pool.setLocalPosition(0, 0.15, -1);
  const water = new StandardMaterial();
  water.diffuse = new Color(0.1, 0.4, 0.52);
  water.emissive = new Color(0.04, 0.12, 0.16);
  water.update();
  apply(pool, water);
  reservoir.addChild(pool);

  for (const [lx, lz] of [
    [-6, -4],
    [6, -4],
    [0, 4],
  ] as Array<[number, number]>) {
    const lamp = new Entity('ResLamp');
    lamp.addComponent('light', {
      type: 'point',
      color: new Color(1, 0.65, 0.35),
      intensity: 1.4,
      range: 14,
      castShadows: false,
    });
    lamp.setLocalPosition(lx, 4, lz);
    reservoir.addChild(lamp);
  }

  const stolen = new Entity('StolenGear');
  stolen.addComponent('render', { type: 'box' });
  stolen.setLocalScale(2.5, 1.2, 1.5);
  stolen.setLocalPosition(5, 0.7, 3);
  const metal = new StandardMaterial();
  metal.diffuse = new Color(0.35, 0.38, 0.4);
  metal.emissive = new Color(0.05, 0.05, 0.06);
  metal.update();
  apply(stolen, metal);
  reservoir.addChild(stolen);

  interacts.add({
    id: 'reservoir_evidence',
    kind: 'inspect',
    prompt: 'Inspect — Stolen gear',
    position: { x: ox + 5, y: -2.0, z: oz - 10 - 22 + 3 },
    radius: 4,
    once: true,
    onActivate: async () => {
      await dialogue.say([
        {
          speaker: 'thought',
          name: 'You',
          text: 'Pumps. Hoses. A trader’s stamp on the crates.',
        },
        {
          speaker: 'thought',
          name: 'You',
          text: 'Someone’s been stealing from Bellwater’s underground reservoir.',
        },
        {
          speaker: 'system',
          text: 'Return to the village. Confront the TRADER with the key + ledger.',
        },
      ]);
      notebook.addEvidence({
        id: 'reservoir_stamp',
        title: 'Trader’s stamp',
        detail: 'Found on stolen reservoir equipment underground.',
        linkedSuspect: 'trader',
      });
      story.setObjective('🎯 Confront the Trader (west of square) — expose them.');
      story.phase = 'reservoir';
      // Surface exit shortcut
      (window as unknown as { __bellwaterSurfaceDrop?: { x: number; y: number; z: number } }).__bellwaterSurfaceDrop =
        {
          x: millX + 4,
          y: 0,
          z: millZ + 4,
        };
      await dialogue.say([
        { speaker: 'narration', text: 'You climb back toward the mill hatch…' },
      ]);
      const surf = (window as unknown as { __bellwaterSurfaceDrop?: { x: number; y: number; z: number } })
        .__bellwaterSurfaceDrop;
      if (surf) {
        // main.ts also handles tunnel drop; set surface drop for next interact tick
        (window as unknown as { __bellwaterTunnelDrop?: { x: number; y: number; z: number } }).__bellwaterTunnelDrop =
          surf;
      }
    },
  });

  let opened = false;
  interacts.add({
    id: 'tunnel_hatch',
    kind: 'use',
    prompt: 'Enter — Hidden hatch',
    position: { x: ox, y: 1, z: oz },
    radius: 3.2,
    onActivate: async () => {
      if (story.phase !== 'tunnel' && story.phase !== 'chase' && story.phase !== 'combat' && story.phase !== 'reservoir') {
        await dialogue.thought('A sealed hatch under the mill. Fix the water channels first.');
        return;
      }
      if (!opened) {
        opened = true;
        await dialogue.say([
          { speaker: 'narration', text: 'Cold air rises from below.' },
          { speaker: 'narration', text: 'Stone steps disappear into the dark.' },
        ]);
      }
      story.event('bellwater.tunnel_entered');
      (window as unknown as { __bellwaterTunnelDrop?: { x: number; y: number; z: number } }).__bellwaterTunnelDrop = {
        x: ox,
        y: -2.4,
        z: oz - 6,
      };
      await dialogue.say([
        { speaker: 'narration', text: 'Footsteps echo ahead… someone else is down here.' },
        { speaker: 'system', text: '🏃 CHASE THEM — Hold SHIFT to sprint.' },
      ]);
      story.setObjective('🏃 CHASE — Sprint after them. Hold SHIFT.');
      story.phase = 'chase';
      (window as unknown as { __bellwaterStartChase?: () => void }).__bellwaterStartChase?.();
    },
  });

  collisions.addBox('tunnel_hatch_col', ox, oz, 1.1, 1.1);

  // Combat victory lands the player in the reservoir chamber
  (window as unknown as { __bellwaterReservoirDrop?: { x: number; y: number; z: number } }).__bellwaterReservoirDrop =
    {
      x: ox,
      y: -2.2,
      z: oz - 10 - 18,
    };
}

function apply(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}
