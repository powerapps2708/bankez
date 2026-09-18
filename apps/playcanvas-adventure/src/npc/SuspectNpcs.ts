import { Entity, type Application } from 'playcanvas';
import { AssetLibrary } from '../world/AssetLibrary';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook, SuspectId } from '../detective/CaseNotebook';
import type { InteractSystem } from '../interact/InteractSystem';
import type { CollisionWorld } from '../world/CollisionWorld';

export const NPC = (id: string) => `assets/bellwater/npc/character-${id}.glb`;

/** Kenney Blocky Characters — real silhouettes, not capsules. */
export async function spawnCharacterNpc(
  app: Application,
  parent: Entity,
  opts: {
    glb: string;
    name: string;
    x: number;
    z: number;
    rotationY?: number;
    scale?: number;
  },
): Promise<Entity> {
  const asset = await loadContainer(app, opts.glb, opts.name);
  const root = new Entity(opts.name);
  root.setPosition(opts.x, 0, opts.z);
  if (opts.rotationY) root.setEulerAngles(0, opts.rotationY, 0);
  parent.addChild(root);

  const mesh = instantiateGlb(asset, `${opts.name}_mesh`);
  const s = opts.scale ?? 1.05;
  mesh.setLocalScale(s, s, s);
  root.addChild(mesh);
  return root;
}

export async function spawnSuspectNpc(
  app: Application,
  parent: Entity,
  opts: {
    id: SuspectId;
    name: string;
    role: string;
    glb: string;
    x: number;
    z: number;
    rotationY?: number;
    collisions: CollisionWorld;
    interacts: InteractSystem;
    dialogue: DialogueManager;
    notebook: CaseNotebook;
    lines: Array<{ text: string; note?: string }>;
  },
) {
  const root = await spawnCharacterNpc(app, parent, {
    glb: opts.glb,
    name: `NPC_${opts.role}`,
    x: opts.x,
    z: opts.z,
    rotationY: opts.rotationY ?? 180,
    scale: 1.08,
  });

  opts.collisions.addBox(`npc_${opts.id}`, opts.x, opts.z, 0.45, 0.45);

  let talked = false;
  opts.interacts.add({
    id: `talk_${opts.id}`,
    kind: 'talk',
    prompt: `Talk — ${opts.role}`,
    position: { x: opts.x, y: 1, z: opts.z },
    radius: 2.5,
    onActivate: async () => {
      if (!talked) {
        opts.notebook.introduceSuspect(opts.id);
        talked = true;
        await opts.dialogue.say([
          {
            speaker: 'system',
            text: `${opts.role}\n${opts.notebook.suspects[opts.id].blurb}\nMOTIVE: ${opts.notebook.suspects[opts.id].motive}`,
          },
        ]);
      }
      await opts.dialogue.say(
        opts.lines.map((l) => ({
          speaker: 'npc' as const,
          name: `${opts.name} · ${opts.role}`,
          text: l.text,
        })),
      );
      for (const l of opts.lines) {
        if (l.note) opts.notebook.addSuspectNote(opts.id, l.note);
      }
      const intro = Object.values(opts.notebook.suspects).filter((s) => s.introduced).length;
      if (intro >= 3) {
        await opts.dialogue.say([
          {
            speaker: 'system',
            text: 'All three suspects heard. Follow the river west to the WATERMILL — open Channel Controls (E) and stop the flood.',
          },
        ]);
      }
    },
  });

  return root;
}

export async function spawnElder(
  app: Application,
  parent: Entity,
  x: number,
  z: number,
): Promise<Entity> {
  // character-m — older/robed look in the pack
  return spawnCharacterNpc(app, parent, {
    glb: NPC('m'),
    name: 'ElderMara',
    x,
    z,
    rotationY: 0,
    scale: 0.78,
  });
}

/** Preload NPC packs used by the chapter. */
export async function preloadNpcs(lib: AssetLibrary) {
  await lib.preload([NPC('m'), NPC('d'), NPC('f'), NPC('h'), NPC('a'), NPC('e')]);
}
