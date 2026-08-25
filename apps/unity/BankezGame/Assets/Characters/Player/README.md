# Bankez Player — Production Asset Specification (Phase 2C)

> **EXTERNAL ASSET REQUIRED** — no 3D character files exist in this repository.

---

## Asset search result

Searched entire repo for `.fbx`, `.glb`, `.gltf`, `.blend`, `.obj`:

**Result: 0 character assets found.**

The TEMP placeholder (`TEMP_PLACEHOLDER_NOT_PRODUCTION`) remains until you import assets below.

---

## Required assets

### Hero model — `Models/BankezHero.fbx`

- Humanoid rig (Unity Avatar)
- ~8k–15k triangles
- Premium, youthful, stylish mobile-game character
- PBR material slots: skin, hair, top, bottom, shoes

### Animations — `Animations/`

| Clip | Loop | Animator use |
|------|------|--------------|
| Idle | yes | Speed blend 0 |
| Walk | yes | Speed blend 2.8 |
| Run | yes | Speed blend 5.5 |
| Jump | no | Jump state |

Future: Emote, Celebrate, Interact, Dance

### Textures — `Textures/`

Albedo + Normal (minimum). Optional ORM/metallic-roughness.

---

## Drop-in workflow (automated)

```
1. Copy BankezHero.fbx → Models/
   └─ BankezCharacterModelImporter auto-configures Humanoid

2. Bankez → Wire Production Model To Prefab
   └─ Instantiates model under ProductionModel_DROP_IN_FBX_HERE

3. Copy animation FBX/clips → Animations/

4. Bankez → Assign Production Animation Clips
   └─ Wires Idle/Walk/Run/Jump by filename

5. Play MyWorld
   └─ PlayerModelDropIn detects humanoid → disables TEMP placeholder
```

No movement, camera, spawn, or bridge code changes needed.

---

## Customization slots (ready)

HEAD · HAIR · FACE · BODY · TOP · BOTTOM · SHOES · BACK · HANDS · ACCESSORY · ARMOR · SPECIAL EFFECT

Bones auto-map when production model loads. Cosmetic prefabs use `PlayerCosmeticAttachment`.

---

## Unity menu

**Bankez → Setup Player System (Phase 2C — Production Character Drop-In)**
