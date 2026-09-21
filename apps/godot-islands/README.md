# WonderRank Islands — Rainy Village

Walk a storm. Follow what the village left behind. Do not expect a narrator.

## Run

```bash
npm run godot
npm run godot:editor
```

On the phone: Home → **Rainy Island**, or the **Islands** tab. That loads the web export from the API.

```bash
npm run godot:export-web
npm run api
```

Engine: `tools/godot/Godot_v4.7.2-stable_linux.x86_64`

## What to do

- Move with the left stick or WASD.
- INTERACT / INSPECT / TALK / ENTER / LEAVE only appears when you are close.
- Talk to three people. They will not explain the plot.
- Follow wet prints west through the trees.
- Enter the cabin. Look at the table. Look at the shelf.
- Find where the river bends under three trunks. Then the shadow behind them.

Coins persist. Discoveries persist. The chest does not refill.

## Architecture

Gameplay (interaction, save, wallet, hunt flags) does not own artwork.
Houses, trees, lamps, and the cabin can later swap procedural art for sprites.
