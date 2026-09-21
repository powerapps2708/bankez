# Unity Phase 2B — Production Character Architecture

**Status:** CODE IS READY — PRODUCTION CHARACTER ASSET IS REQUIRED

The working prototype (walk, camera, READY) is preserved. Phase 2B upgrades architecture, movement polish, Animator blend tree, and multiplayer-ready identity — **without** claiming placeholder geometry is final art.

---

## What changed

### New scripts

| Script | Purpose |
|--------|---------|
| `PlayerActor` | Local/remote identity hub, customization hook, locomotion snapshot |
| `PlayerLocomotionSnapshot` | Future net sync struct |
| `PlayerCustomizationProfile` | Hair/outfit/armor ids (data only) |
| `GameplayInputRouter` | Central input — Editor / mobile / gamepad later |
| `PlayerHapticsHook` | No-op stub for future mobile haptics |
| `PlayerAnimatorBuilder` (Editor) | Speed blend tree + air states |

### Upgraded scripts

| Script | Upgrade |
|--------|---------|
| `PlayerMovementController` | SmoothDamp accel/decel/rotation, ground sphere cast, sprint flag |
| `PlayerAnimationController` | Animator-only params; placeholder feedback via `PlayerCharacterVisuals` |
| `PlayerCameraController` | Velocity lead, player-aware collision, target-bound input |
| `PlayerCharacterVisuals` | Production vs placeholder roots, 12 attachment slots |
| `PlayerCharacterFactory` | `CreateTemporaryPlaceholder()` — clearly labelled TEMP |
| `PlayerSpawnController` | Input router, `PlayerActor` wiring |
| `PlayerSystemSetup` | Phase 2B menu + blend tree animator |

### Unchanged (not broken)

- `WonderRankBridge`, `WorldSceneController`, `sample-world.json`, world buildings/trees

---

## Folder structure

```
Assets/Characters/Player/
├── Models/           ← Import humanoid FBX here
├── Materials/
├── Textures/
├── Animations/       ← PlayerLocomotion.controller + Mixamo clips
├── Prefabs/          ← PlayerCharacter.prefab
└── Customization/    ← Future cosmetic prefabs
```

---

## Animation architecture

**Controller:** `PlayerLocomotion.controller`

| Parameter | Type | Driven by |
|-----------|------|-----------|
| Speed | float | `PlayerAnimationController` |
| MoveBlend | float | same (blend tree) |
| IsGrounded | bool | movement |
| IsJumping | bool | movement |
| VerticalSpeed | float | movement |
| Land | trigger | on ground contact |
| Emote / Celebrate / Interact | trigger | future |

**Locomotion blend tree (Speed thresholds):**

- 0 → Idle  
- 2.8 → Walk  
- 4.8 → Run  
- 7.2 → Sprint  

*(Matches default `PlayerMovementSettings` — tune together in Inspector.)*

**Air chain:** Locomotion → Jump → Fall → Land → Locomotion

TEMP stub clips (`TEMP_Idle`, etc.) must be **replaced** with Mixamo/production clips.

---

## Camera architecture

- Third-person orbit on `Main Camera` (`PlayerCameraController`)
- Input from player's `PlayerInputAdapter` (not global Find every frame)
- SphereCast collision + skip hits on player hierarchy
- Subtle velocity lead for game feel
- Mobile: `MobileTouchInputSource` stub → RN bridge later

---

## Multiplayer-ready (not implemented)

`PlayerActor` supports:

- `isLocalPlayer` — only local player reads input / moves
- `playerId`, `displayName`
- `CaptureLocomotion()` — future net payload

Spawn additional instances with `isLocalPlayer = false` later.

---

## Unity Editor steps (required once)

1. Open `MyWorld.unity`
2. **WonderRank → Setup Player System (Phase 2B — Production Architecture)**
3. Save scene
4. Play → **Game** tab

---

## Play Mode test steps

1. World loads — buildings/trees visible  
2. Console: `READY`  
3. TEMP character spawns (stylized silhouette — **not production**)  
4. WASD walk — smooth accel/decel  
5. Shift sprint  
6. Space jump / land  
7. RMB + drag — camera orbit  
8. Walk near building — camera pulls in, no harsh clip  
9. Stop — no jitter/slide  

---

## Production assets still required

### 3D Character model

| Spec | Detail |
|------|--------|
| Format | FBX, Humanoid rig |
| Style | Premium, youthful, stylish, WonderRank-branded — **not** babyish/educational mascot |
| Tris | ~8k–15k mobile target |
| Avatar | Unity Humanoid, configured |
| Import path | `Assets/Characters/Player/Models/WonderRankHero.fbx` |

### Textures & materials

- PBR: skin, hair, outfit slots  
- Path: `Materials/`, `Textures/`

### Animations (Mixamo or custom)

| Clip | Loop |
|------|------|
| Idle | yes |
| Walk | yes |
| Run | yes |
| Sprint / Fast Run | yes |
| Jump | no |
| Falling Idle | yes |
| Hard Land | no |

Replace `TEMP_*` motions in blend tree states.

### Drop-in steps

1. Import FBX → Rig **Humanoid**  
2. Assign clips to `PlayerLocomotion.controller` blend tree + air states  
3. Place model under `ProductionModel_DROP_IN_FBX_HERE` in prefab  
4. Disable `TEMP_PLACEHOLDER_NOT_PRODUCTION`  
5. Call `SetProductionModelActive(true)` on `PlayerCharacterVisuals`  

**No movement/camera code changes needed.**

---

## Placeholder limitations (current)

- TEMP multi-part silhouette — **not production quality**  
- TEMP animation clips are 1-frame stubs — motion comes from blend params + subtle visual feedback only  
- No IK, foot placement, or emotes yet  
- Mobile touch UI not wired (architecture ready)

---

*Phase 2B — Aug 24, 2026*
