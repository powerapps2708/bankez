# Unity Phase 2 — Player Character, Movement & Camera

| Status | Implemented (architecture + placeholders) |
| Engine | Unity 2022.3.62f1 |
| Render pipeline | **Built-in** (no migration) |
| Input | **Legacy Input Manager** + adapter pattern for mobile/RN later |

---

## Inspection summary (pre-implementation)

| Area | Finding |
|------|---------|
| Scene | `MyWorld.unity` — WonderRankBridge, WorldScene, PlayerSpawn wired |
| Bridge | `WonderRankBridge.cs` — LOAD_WORLD, READY — **unchanged** |
| World | `WorldSceneController` — ground/buildings from JSON — **preserved** |
| Character assets | **None** in repo |
| Prefabs | **None** (runtime factory until Setup menu run) |
| Packages | Minimal — no URP, no Input System package |
| Camera | Main Camera — static until `PlayerCameraController` |

---

## Implementation plan (executed)

1. **Input layer** — `IGameplayInputSource` + Editor keyboard + mobile stub
2. **Movement** — `CharacterController`, camera-relative, accel/decel, jump
3. **Animation** — Animator params + placeholder visual motion until Mixamo clips
4. **Camera** — third-person orbit, smooth follow, spherecast collision
5. **Spawn** — `PlayerSpawnController` at existing `PlayerSpawn`
6. **Visuals** — attachment slot architecture + labeled placeholder
7. **Editor** — `WonderRank → Setup Player System (Phase 2)` one-click wire

---

## Files created

### Scripts (`Assets/Scripts/Player/`)

| Script | Role |
|--------|------|
| `PlayerMovementSettings.cs` | Tunable speeds, gravity, rotation |
| `IGameplayInputSource.cs` | Input abstraction |
| `EditorKeyboardInputSource.cs` | WASD, Shift, Space, RMB look |
| `MobileTouchInputSource.cs` | Stub for joystick/camera drag |
| `PlayerInputAdapter.cs` | Routes input to systems |
| `PlayerMovementController.cs` | Third-person movement |
| `PlayerAnimationController.cs` | Animator params / placeholder bob |
| `PlayerCameraController.cs` | Follow + orbit + collision |
| `PlayerSpawnController.cs` | Spawn at PlayerSpawn |
| `PlayerCharacterVisuals.cs` | Cosmetic attachment slots |
| `PlayerCharacterFactory.cs` | TEMP placeholder humanoid |

### Editor (`Assets/Scripts/WonderRank/Editor/`)

| Script | Role |
|--------|------|
| `PlayerSystemSetup.cs` | Menu setup + prefab + scene wire |

### Docs

| File | Role |
|------|------|
| `Assets/Characters/Player/README.md` | Production asset requirements |

### Modified

| File | Change |
|------|--------|
| `WorldSceneController.cs` | Spawns player via `PlayerSpawnController`; removed orange capsule marker |

---

## Unity Editor steps (you must run once)

1. Open `MyWorld.unity`
2. Menu: **WonderRank → Validate MyWorld Scene**
3. Menu: **WonderRank → Setup Player System (Phase 2)**
4. Press **Play** → select **Game** tab

---

## How to test

| Control | Action |
|---------|--------|
| **W A S D** | Move (camera-relative) |
| **Shift (hold)** | Sprint |
| **Space** | Jump |
| **Right mouse + drag** | Rotate camera |
| **E** | Interact (hook, no gameplay yet) |
| **G** | Emote (hook, no gameplay yet) |

### Checklist

- [ ] World loads (green ground, buildings, trees)
- [ ] Console: `[WonderRankBridge] → RN: READY`
- [ ] Blue placeholder character spawns at plot center
- [ ] Walk / run / sprint feel smooth
- [ ] Character rotates smoothly toward movement
- [ ] Camera follows without harsh snapping
- [ ] Camera pulls in near buildings (collision)
- [ ] Jump + land works
- [ ] No compile errors

---

## Assets required from you (production)

See [`Assets/Characters/Player/README.md`](../apps/unity/WonderRankGame/Assets/Characters/Player/README.md):

1. **Humanoid character FBX** (Blender custom or Mixamo)
2. **6+ animation clips** (Idle, Walk, Run, Sprint, Jump, Fall, Land)
3. **PBR textures/materials**

Drop-in replaces placeholder **without** rewriting movement/camera code.

---

## Remaining limitations (honest)

| Limitation | Notes |
|------------|-------|
| Placeholder visuals | Multi-part primitive silhouette — **not final art** |
| Animator states empty | Controller shell created; **no motion clips** until Mixamo import |
| Mobile touch UI | Stub only — RN joystick wiring is a later phase |
| No root motion | Code-driven CharacterController |
| No IK / foot placement | Future phase |
| Camera collision | SphereCast — may need layer tuning for complex meshes |
| Multiplayer / build editor / messaging | **Not in scope** |

---

## Bridge compatibility

- `WonderRankBridge` unchanged
- `sample-world.json` unchanged
- `READY` still emitted after `LOAD_WORLD`
- R3F mobile fallback unchanged

---

*Phase 2 player foundation — Aug 24, 2026*
