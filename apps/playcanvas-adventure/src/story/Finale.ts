import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook } from '../detective/CaseNotebook';
import type { InteractSystem } from '../interact/InteractSystem';
import type { StoryDirector } from '../story/StoryDirector';
import type { WonderRankBridge } from '../bridge/wonderrankBridge';
import type { AudioManager } from '../audio/AudioManager';

/** Final reveal + floodgate + claim ceremony — concrete gameplay actions. */
export function setupFinale(opts: {
  interacts: InteractSystem;
  dialogue: DialogueManager;
  notebook: CaseNotebook;
  story: StoryDirector;
  bridge: WonderRankBridge;
  audio: AudioManager;
}) {
  const { interacts, dialogue, notebook, story, bridge, audio } = opts;

  interacts.add({
    id: 'expose_trader',
    kind: 'talk',
    prompt: 'Confront — TRADER',
    position: { x: -10, y: 1, z: -16 },
    radius: 2.8,
    onActivate: async () => {
      if (story.phase !== 'reservoir' && story.phase !== 'reveal' && story.phase !== 'floodgate') {
        await dialogue.thought('I still need proof from the tunnels below the mill.');
        return;
      }
      const hasKey = notebook.evidence.some((e) => e.id === 'water_system_key');
      const hasLedger =
        notebook.evidence.some((e) => e.id === 'clue_ledger') ||
        notebook.evidence.some((e) => e.id === 'reservoir_stamp');
      if (!hasKey) {
        await dialogue.say([
          { speaker: 'npc', name: 'Sera · TRADER', text: 'Accusations without the key? Leave.' },
        ]);
        return;
      }
      if (!hasLedger && !notebook.evidence.some((e) => e.id === 'reservoir_stamp')) {
        await dialogue.say([
          { speaker: 'npc', name: 'Sera · TRADER', text: 'You have a key. That proves nothing about me.' },
        ]);
        return;
      }
      story.phase = 'reveal';
      await dialogue.say([
        { speaker: 'npc', name: 'You', text: 'The ledger. The key. The night runs to the reservoir.' },
        { speaker: 'npc', name: 'Sera · TRADER', text: '…You weren’t supposed to find the lower channel.' },
        { speaker: 'narration', text: 'Elder Mara arrives with villagers. The proof is shown.' },
        { speaker: 'npc', name: 'Elder Mara', text: 'Sera Vale — by Bellwater law, you are held.' },
      ]);
      notebook.addNote('Sera exposed using ledger + water-system key.');
      story.setObjective('🎯 Close the final floodgate with the key.');
      story.phase = 'floodgate';
      story.event('bellwater.culprit_exposed');
    },
  });

  interacts.add({
    id: 'final_floodgate',
    kind: 'use',
    prompt: 'Use Key — Floodgate',
    position: { x: -22, y: 1, z: -38 },
    radius: 2.8,
    onActivate: async () => {
      if (story.phase !== 'floodgate' && story.phase !== 'reveal') {
        await dialogue.thought('The final gate still needs the key — and the truth.');
        return;
      }
      if (!notebook.evidence.some((e) => e.id === 'water_system_key')) {
        await dialogue.thought('I need the water-system key.');
        return;
      }
      await dialogue.say([
        { speaker: 'narration', text: 'Water rises against the stone…' },
        { speaker: 'narration', text: 'You turn the key. Gears scream. The gate drops.' },
        { speaker: 'narration', text: 'Pressure falls. The channels steady.' },
      ]);
      audio.playBell(0.45);
      story.setObjective('🏝️ Return to the square — Bellwater waits.');
      story.phase = 'claimed';
      story.event('bellwater.floodgate_closed');
    },
  });

  interacts.add({
    id: 'claim_ceremony',
    kind: 'talk',
    prompt: 'Speak — Elder Mara',
    position: { x: 0.4, y: 1, z: -8 },
    radius: 3,
    onActivate: async () => {
      if (story.phase !== 'claimed') {
        await dialogue.npc('Elder Mara', 'Bellwater needs you at the floodgate — and the truth.');
        return;
      }
      await dialogue.say([
        { speaker: 'npc', name: 'Villager', text: 'You saved us.' },
        { speaker: 'npc', name: 'Villager', text: 'The water is flowing again.' },
        { speaker: 'npc', name: 'Elder Mara', text: 'Bellwater remembers. This island is yours to protect.' },
        { speaker: 'system', text: '🏝️ BELLWATER IS YOURS\nISLAND CLAIMED' },
        { speaker: 'narration', text: 'But is the danger really over?' },
      ]);
      story.setObjective('🏝️ Bellwater claimed — Chapter 1 complete.');
      bridge.event('bellwater.claimed', { islandId: 'bellwater' });
      audio.playBell(0.6);
    },
  });
}
