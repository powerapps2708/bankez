# Unity Phase 2C — Production Character Drop-In

**Status: CODE IS READY — EXTERNAL ASSET REQUIRED**

No `.fbx`, `.glb`, `.blend`, or `.obj` character assets exist in this repository.
The TEMP placeholder remains active until you import a genuine humanoid model.

---

## What was already ready (Phase 2B)

| System | Status |
|--------|--------|
| `PlayerMovementController` | Smooth accel/decel, sprint, jump, ground cast |
| `PlayerCameraController` | Orbit, collision, velocity lead |
| `PlayerAnimationController` | Animator param driving (Speed blend tree) |
| `PlayerCharacterVisuals` | 12 attachment slots, placeholder/production roots |
| `PlayerSpawnController` | Single spawn authority |
| `PlayerInputAdapter` + `MobileTouchInputSource` | Input abstraction |
| `PlayerLocomotion.controller` | Blend tree Idle→Walk→Run→Sprint + air states |
| `WonderRankBridge` / `WorldSceneController` | Unchanged |

---

## What Phase 2C added

### New runtime scripts

| Script | Purpose |
|--------|---------|
| `PlayerModelDropIn` | Auto-detect humanoid in ProductionModel root |
| `PlayerCharacterBootstrap` | Init on spawn: drop-in, camera framing, capsule sizing |
| `PlayerFootIK` | Humanoid foot placement via `OnAnimatorIK` |
| `PlayerIdleVariation` | Subtle idle float param (production model only) |
| `PlayerCosmeticAttachment` | Marks cosmetic prefabs with slot + catalog key |

### New editor scripts

| Script | Purpose |
|--------|---------|
| `WonderRankCharacterModelImporter` | Auto Humanoid FBX config for `Models/` |
| `PlayerCharacterClipAssigner` | Wire clips by name to Animator |
| `PlayerCharacterDropInSetup` | Phase 2C menu + wire model to prefab |

### Menu items

- **WonderRank → Setup Player System (Phase 2C — Production Character Drop-In)**
- **WonderRank → Wire Production Model To Prefab**
- **WonderRank → Assign Production Animation Clips**

---

## EXTERNAL ASSET REQUIRED

### 1. Hero model

| Spec | Value |
|------|-------|
| File | `Assets/Characters/Player/Models/WonderRankHero.fbx` |
| Rig | Unity Humanoid |
| Tris | 8k–15k |
| Style | Premium youthful mobile-game hero |

### 2. Animation clips

Import to `Assets/Characters/Player/Animations/`:

| Clip name contains | State |
|--------------------|-------|
| Idle | Blend @ 0 |
| Walk | Blend @ 2.8 |
| Run | Blend @ 4.8 |
| Sprint | Blend @ 7.2 |
| Jump | Jump state |
| Fall | Fall state |
| Land | Land state |

Mixamo workflow: download FBX **without skin** for animations, **with skin** for hero model.

### 3. Textures / materials

Place in `Textures/` and `Materials/` — PBR albedo + normal minimum.

---

## Unity Editor steps

1. Open `MyWorld.unity`
2. **WonderRank → Setup Player System (Phase 2C — Production Character Drop-In)**
3. Import `WonderRankHero.fbx` → `Assets/Characters/Player/Models/`
4. **WonderRank → Wire Production Model To Prefab**
5. Import Mixamo clips → `Assets/Characters/Player/Animations/`
6. **WonderRank → Assign Production Animation Clips**
7. Save scene · Play → Game tab

---

## Play Mode test checklist

- [ ] MyWorld loads, buildings visible
- [ ] Console: `READY`
- [ ] Player spawns from `PlayerCharacter.prefab`
- [ ] Walk / run / sprint smooth
- [ ] Jump / fall / land
- [ ] Camera follow + orbit + collision
- [ ] No Console errors

With no external assets: TEMP placeholder + stub animations (not production quality).

---

## Next phase after 2C

Import the real WonderRank hero art asset, then:
- Cosmetic catalog + Addressables
- Mobile touch UI wired via RN bridge
- Emotes / celebrate animations
- Android device build

*Phase 2C — Aug 24, 2026*
