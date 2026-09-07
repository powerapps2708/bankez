# Bankez Unity Game Client

Unity project for **MY WORLD**, character, and arenas (Layer 2).

## Prerequisites

- [Unity Hub](https://unity.com/download) with **Unity 2022.3 LTS** (or 6000 LTS when stable for Android)
- Android Build Support module
- Node 20+ (for RN bridge export scripts)

## First-time setup

1. Open Unity Hub → **Add** → select this folder:
   ```
   apps/unity/BankezGame
   ```
2. Open project → open scene `Assets/Scenes/MyWorld.unity`
3. Menu **Bankez → Validate MyWorld Scene** (wires references)
4. Play in Editor — Console should show `READY` + ground/buildings

> **Phone setup:** see [UNITY-PHONE-SETUP.md](../../docs/UNITY-PHONE-SETUP.md) (~1–1.5 hr one-time)

> **Player movement + camera (Phase 2):** see [UNITY-PHASE2-PLAYER.md](../../docs/UNITY-PHASE2-PLAYER.md)

## Project layout

```
BankezGame/
├── Assets/
│   ├── Scenes/MyWorld.unity      # Main explorable world scene
│   ├── Scripts/Bankez/           # C# bridge + world loader
│   └── StreamingAssets/          # Dev sample payloads
├── Packages/manifest.json
└── ProjectSettings/
```

## Bridge protocol

React Native sends JSON messages (see `packages/game-bridge`):

| RN → Unity | Purpose |
|---|---|
| `LOAD_WORLD` | Full `UnityWorldSnapshot` |
| `PATCH_WORLD` | Partial update after build |
| `SET_BUILD_MODE` | Toggle placement mode |
| `SET_TOUCH_INPUT` | Virtual joystick + camera drag |
| `SET_ACTION_INPUT` | Jump / interact / sit / emote buttons |
| `PAUSE` / `RESUME` | App lifecycle |

| Unity → RN | Purpose |
|---|---|
| `READY` | Scene loaded |
| `EXIT` | User pressed exit |
| `REQUEST_PLACE` | Tap ground in build mode |
| `ENTER_BUILDING` | Enter interior |
| `OPEN_PRACTICE` | Quiz station interact |

## Android export (for Expo Dev Client)

> Run after Unity Android module is configured.

```bash
# From repo root — script added in Phase 2 spike
npm run unity:export:android
```

Export produces `unityLibrary/` consumed by `packages/expo-bankez-unity/android`.

**Until export is run**, the mobile app uses the **R3F prototype** automatically.

## Art pipeline

- **Kenney CC0 (world):** `npm run import:world-assets` → mobile GLBs; `npm run import:kenney-unity` → Unity FBX
- Unity batchmode: **Bankez → Phase 2 → Import Kenney Prefabs** (or auto via `npm run unity:export:android`)
- Catalog sync: `npm run sync:unity-catalog` → `StreamingAssets/world-catalog.json` → GameDatabase
- Models: Blender → FBX → Unity prefabs in `Resources/Bankez/Kenney/`
- Catalog slugs map to `assetKey` + `modelGlb` in `world-catalog.ts`

## Related docs

- [GAMING-ARCHITECTURE.md](../../docs/GAMING-ARCHITECTURE.md)
- [MY_WORLD_GAME.md](../../docs/MY_WORLD_GAME.md)
