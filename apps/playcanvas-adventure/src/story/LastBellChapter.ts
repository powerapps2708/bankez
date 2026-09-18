import type { Application, Entity } from 'playcanvas';
import type { AudioManager } from '../audio/AudioManager';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook } from '../detective/CaseNotebook';
import { NPC, preloadNpcs, spawnElder, spawnSuspectNpc } from '../npc/SuspectNpcs';
import { WatermillPuzzle } from '../puzzle/WatermillPuzzle';
import type { StoryDirector } from '../story/StoryDirector';
import { AssetLibrary } from '../world/AssetLibrary';
import type { BellwaterWorldContext } from '../world/BellwaterWorld';
import { buildHiddenTunnel } from '../world/HiddenTunnel';

/** Wires THE LAST BELL chapter content onto the existing valley. */
export async function setupLastBellChapter(opts: {
  app: Application;
  world: BellwaterWorldContext;
  dialogue: DialogueManager;
  notebook: CaseNotebook;
  audio: AudioManager;
  story: StoryDirector;
}): Promise<{ mill: Entity; elder: Entity }> {
  const { app, world, dialogue, notebook, story } = opts;
  const root = world.root;
  const lib = new AssetLibrary(app);
  await preloadNpcs(lib);

  const mill = world.landmarks.millRoot;
  const millPos = mill.getPosition();

  // Elder starts near the square — runs to player in opening
  const elder = await spawnElder(app, root, 4, -3);

  await spawnSuspectNpc(app, root, {
    id: 'miller',
    name: 'Harren',
    role: 'MILLER',
    glb: NPC('d'),
    x: millPos.x + 4.5,
    z: millPos.z + 2,
    rotationY: -40,
    collisions: world.collisions,
    interacts: world.interacts,
    dialogue,
    notebook,
    lines: [
      {
        text: 'The wheel shouldn’t stop like that. Not unless the floodgate was forced.',
        note: 'Miller claims the floodgate was forced.',
      },
      { text: 'I was home. Ask anyone on the east lane.', note: 'Miller alibi: east lane.' },
      { text: 'If the council replaces this mill… what’s left for me?' },
    ],
  });

  await spawnSuspectNpc(app, root, {
    id: 'trader',
    name: 'Sera',
    role: 'TRADER',
    glb: NPC('f'),
    x: -10,
    z: -16,
    rotationY: 140,
    collisions: world.collisions,
    interacts: world.interacts,
    dialogue,
    notebook,
    lines: [
      {
        text: 'I was at the dock unloading. Rain or not, goods don’t wait.',
        note: 'Trader alibi: dock unloading.',
      },
      {
        text: 'Those old tunnels? Smugglers’ stories. I wouldn’t know the way.',
        note: 'Trader denies knowing tunnels.',
      },
      { text: 'Keep your nose out of my ledgers.' },
    ],
  });

  await spawnSuspectNpc(app, root, {
    id: 'ferryman',
    name: 'Orrin',
    role: 'FERRYMAN',
    glb: NPC('h'),
    x: -8,
    z: 28,
    rotationY: 200,
    collisions: world.collisions,
    interacts: world.interacts,
    dialogue,
    notebook,
    lines: [
      {
        text: 'Boat’s gone. Taken before dawn. I never left the shore.',
        note: 'Ferryman alibi: never left shore.',
      },
      {
        text: 'Someone paid for night runs last month. I don’t ask names.',
        note: 'Ferryman took night-run pay.',
      },
      { text: 'The reservoir route isn’t for strangers.' },
    ],
  });

  // Meaningful clues near visible landmarks
  addClue(world, dialogue, notebook, {
    id: 'clue_footprints',
    title: 'Muddy footprints',
    detail: 'Fresh boot prints lead from the dock toward the mill — deep heel, left-heavy.',
    x: -4,
    z: -18,
    thought: 'These footprints are fresh. Left boot digs deeper — hurried.',
  });

  addClue(world, dialogue, notebook, {
    id: 'clue_lock',
    title: 'Broken floodgate lock',
    detail: 'The old lock is pried open. Metal shavings still bright in the rain.',
    x: millPos.x - 6,
    z: millPos.z - 4,
    thought: 'Pried open — not rusted through. Someone forced this recently.',
  });

  addClue(world, dialogue, notebook, {
    id: 'clue_cloth',
    title: 'Torn mill cloth',
    detail: 'A scrap of coarse brown cloth snagged on the mill railing.',
    x: millPos.x + 1,
    z: millPos.z + 3,
    thought: 'Coarse brown cloth… matches a miller’s apron?',
    linkedSuspect: 'miller',
  });

  addClue(world, dialogue, notebook, {
    id: 'clue_ledger',
    title: 'Damp ledger page',
    detail: 'A wet page lists night deliveries to “RESERVOIR — KEEP HIDDEN”.',
    x: 6,
    z: -12,
    thought: 'Night deliveries to the reservoir. Someone’s been using the tunnels.',
    linkedSuspect: 'trader',
  });

  const puzzle = new WatermillPuzzle(app, root, dialogue, story, world.interacts, {
    x: millPos.x,
    z: millPos.z,
  });
  (window as unknown as { __bellwaterMillPuzzle?: WatermillPuzzle }).__bellwaterMillPuzzle = puzzle;

  buildHiddenTunnel({
    app,
    root,
    dialogue,
    notebook,
    interacts: world.interacts,
    collisions: world.collisions,
    story,
    millX: millPos.x,
    millZ: millPos.z,
  });

  const fisher = world.interacts.items.find((i) => i.id === 'npc_fisher');
  if (fisher) {
    fisher.onActivate = async () => {
      await dialogue.say([
        {
          speaker: 'npc',
          name: 'Villager',
          text: 'Boat’s gone. Footprints headed for the mill before dawn.',
        },
        { speaker: 'thought', name: 'You', text: 'Footprints to the mill… and the floodgate.' },
      ]);
      notebook.addNote('Villager saw footprints toward the mill before dawn.');
    };
  }

  const crate = world.interacts.items.find((i) => i.id === 'clue_crate');
  if (crate) {
    crate.onActivate = async () => {
      await dialogue.thought('A soaked ribbon on the crate — blue thread from the ferry office.');
      notebook.addEvidence({
        id: 'clue_ferry_ribbon',
        title: 'Ferry ribbon',
        detail: 'Blue ferry-office thread tied to a crate near the square.',
        linkedSuspect: 'ferryman',
      });
    };
  }

  const millUse = world.interacts.items.find((i) => i.id === 'watermill_use');
  if (millUse) {
    millUse.prompt = 'Open — Channel controls';
    millUse.onActivate = async () => {
      const p = (window as unknown as { __bellwaterMillPuzzle?: WatermillPuzzle }).__bellwaterMillPuzzle;
      if (p) {
        // Trigger same as console
        const consoleItem = world.interacts.items.find((i) => i.id === 'watermill_console');
        if (consoleItem) await consoleItem.onActivate();
      }
    };
  }

  const bellLook = world.interacts.items.find((i) => i.id === 'bell_tower_look');
  if (bellLook) {
    bellLook.onActivate = async () => {
      await dialogue.thought('The village bell. Three rings meant danger — everyone knows that.');
    };
  }

  return { mill, elder };
}

function addClue(
  world: BellwaterWorldContext,
  dialogue: DialogueManager,
  notebook: CaseNotebook,
  clue: {
    id: string;
    title: string;
    detail: string;
    x: number;
    z: number;
    thought: string;
    linkedSuspect?: 'miller' | 'trader' | 'ferryman';
  },
) {
  world.interacts.add({
    id: clue.id,
    kind: 'inspect',
    prompt: 'Inspect',
    position: { x: clue.x, y: 1, z: clue.z },
    radius: 2.3,
    once: true,
    onActivate: async () => {
      await dialogue.say([{ speaker: 'thought', name: 'You', text: clue.thought }]);
      notebook.addEvidence({
        id: clue.id,
        title: clue.title,
        detail: clue.detail,
        linkedSuspect: clue.linkedSuspect,
      });
    },
  });
}
