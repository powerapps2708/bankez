# Unity Track — Production 3D World

WonderRank’s **production** game client lives in Unity. Expo Go / R3F is the Phase 1 prototype only.

## Current status (Phase 2)

| Step | Status | Notes |
|---|---|---|
| 2.U1 Unity scaffold | ✅ | `apps/unity/WonderRankGame`, MyWorld scene |
| 2.U2 RN bridge | ✅ | `packages/game-bridge`, `expo-wonderrank-unity` |
| 2.U3 World loader | ✅ | `WorldSceneController` + plot composer |
| 2.U4 Mobile input | ✅ | `SET_TOUCH_INPUT` + `SET_ACTION_INPUT` |
| 2.U5 Character | ⚠️ | FBX + anims in editor; cosmetics partial |
| 2.U5b Kenney world assets | ✅ | 40 FBX → Resources/WonderRank/Kenney prefabs |
| 2.U6 Build mode | ⚠️ | Ghost + `REQUEST_PLACE` — needs device test |
| 2.U7 Addressables | ❌ | Not started |
| 2.U8 Arena scene | ❌ | Arena placements merge in bridge; no separate scene |
| 2.U9 Game mode overlay | ❌ | Not started |
| 2.U10 Feature flags | ✅ | `EXPO_PUBLIC_UNITY_WORLD`, renderer auto |

## Architecture

```
React Native (education, economy UI, navigation)
        ↕ JSON bridge (packages/game-bridge)
Unity (MY WORLD, character, arenas, interiors)
        ↕ REST (auth token in snapshot)
WonderRank API (economy authority, placements)
```

## One-time device setup

1. **Export Unity library** (requires Unity 2022.3 + Android module):

```bash
npm run unity:export:android
```

This runs headless prep (GameDatabase sync + scene validation) then exports to  
`packages/expo-wonderrank-unity/android/unityLibrary/`.

2. **Rebuild Expo Dev Client** (Unity is not in Expo Go):

```bash
cd apps/mobile
EXPO_PUBLIC_UNITY_WORLD=true npx expo run:android
```

3. **Point API at your machine** — set `EXPO_PUBLIC_API_URL` in `.env` or `app.config`.

See also: [UNITY-PHONE-SETUP.md](./UNITY-PHONE-SETUP.md)

## Bridge messages (RN → Unity)

| Type | Purpose |
|---|---|
| `LOAD_WORLD` | Full world snapshot from API |
| `PATCH_WORLD` | After buy/place/move |
| `SET_BUILD_MODE` | Placement mode + selected catalog item |
| `SET_TOUCH_INPUT` | Joystick + camera (32ms tick) |
| `SET_ACTION_INPUT` | `jump` \| `interact` \| `sit` \| `emote` |
| `PAUSE` / `RESUME` | App background |

## Bridge messages (Unity → RN)

| Type | Purpose |
|---|---|
| `READY` | Scene ready — RN sends `LOAD_WORLD` |
| `EXIT` | Back to app shell |
| `REQUEST_PLACE` | Tap ground in build mode |
| `ENTER_BUILDING` | Near interior placement |
| `OPEN_PRACTICE` | Quiz zone interact |

## Editor workflow

1. Open `apps/unity/WonderRankGame` in Unity Hub (2022.3 LTS)
2. **WonderRank → Validate MyWorld Scene**
3. **WonderRank → Phase 2 → Sync Game Database** (creates `GameDatabase.asset`)
4. Play MyWorld — uses `StreamingAssets/sample-world.json` in editor
5. Before shipping: `npm run unity:export:android`

## Renderer selection (mobile)

`apps/mobile/lib/worldRenderer.ts`:

- **Expo Go** → 2D walk mode (honest fallback)
- **Dev Client + unityLibrary** + `EXPO_PUBLIC_UNITY_WORLD=true` → Unity
- Override: `EXPO_PUBLIC_WORLD_RENDERER=unity|r3f|2d|auto`

## Next assets (quality gap vs vision)

1. ~~Import Kenney Suburban into Unity prefabs~~ ✅
2. ~~Kenney Furniture Kit for interior props~~ ✅ — isometric sprites + Unity FBX prefabs
3. Rigged player (Kenney Animated Characters or Mixamo)
4. Enterable interior scenes (additive load on `ENTER_BUILDING`)
5. Arena scene (2.U8) — separate Unity scene or zone in MyWorld

## Related

- [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md)
- [PHASE-PLAN.md](./PHASE-PLAN.md) § Phase 2
- [apps/unity/README.md](../apps/unity/README.md)
