# WonderRank Visual Art Direction

| Field | Value |
|---|---|
| **Version** | 1.0 |
| **Date** | August 24, 2026 |
| **Status** | Canonical — Unity world & asset pipeline target |
| **Related** | [UI-UX-DESIGN.md](./UI-UX-DESIGN.md) · [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) · [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) |

---

## 1. Purpose of This Document

This document translates **visual quality intent** into an **original WonderRank identity**.

Reference images supplied by the product owner illustrate:

- 3D world quality and polish bar
- Arena scale and spatial composition
- Environment density and landmarks
- Character-to-world proportions
- Lighting, color, and atmosphere
- Social multiplayer feeling
- Home/world and reward presentation

**Those references are inspiration only.**

We do **NOT** copy characters, logos, UI, exact layouts, proprietary assets, or branded environments from any reference.

WonderRank must feel like:

> **A real polished 3D social mobile game where banking-exam questions are the competitive gameplay mechanic.**

Not: *"educational app + some 3D blocks."*

---

## 2. WonderRank Original Visual Identity

### 2.1 One-Line Target

**Premium stylized 3D · Indian banking grind energy · social show-off world · exam credibility intact.**

### 2.2 Core Feeling

The player should want to:

**EXPLORE → PLAY → COMPETE → EARN → UNLOCK → CUSTOMIZE → BUILD → SHOW OFF → INVITE FRIENDS → PLAY AGAIN**

The environment must create the reaction:

> *"Wait — this is actually a game."*

### 2.3 What Makes WonderRank Distinct (Not Reference Clones)

| Dimension | WonderRank direction | Avoid copying from references |
|---|---|---|
| **Theme** | Personal **study plot** that grows into a neighborhood; trophies from **banking exam mastery** | Generic fantasy crystals, unrelated mansion sims |
| **Landmarks** | Exam-themed monuments (Quant Gate, Reasoning Arch, GA Fountain, streak flame) | Floating magic obelisks, treasure caves as-is |
| **Social vibe** | Friends visit **your world** after you grind; compete in **arenas** tied to syllabus topics | MMO town squares, unrelated character presets |
| **Color story** | Dark cinematic base (RN app) + **warm gold reward bursts** + **cyan/teal progress accents** in Unity zones | Purple-only fantasy palettes, hyper-saturated chaos |
| **Character** | Youthful Indian banking aspirant (20–25), stylized semi-realistic, modular cosmetics | Low-poly viking creator, anime princess sliders |
| **Economy read** | Coins and unlocks visibly **earned from questions** — world is proof of effort | Random loot rooms disconnected from learning |

### 2.4 Tone Guardrails

| ✅ Yes | ❌ No |
|---|---|
| Premium mobile game presentation | Empty green planes |
| Strong silhouettes & readable paths | Random Unity cubes as "buildings" |
| Layered scenery & depth | Flat lighting, dead environments |
| Youthful, confident, flex-worthy | Childish / kindergarten / chibi |
| Colorful with hierarchy | Visually chaotic clutter |
| Purposeful VFX on rewards & wins | Excessive HUD in world view |
| Smooth third-person camera | Cheap ed-tech aesthetic |

---

## 3. Design Principles (Translated from References)

### 3.1 World Quality & Arena Scale

**From references:** Circular hubs, wide paths, central focal points, elevated overview readability.

**WonderRank translation:**

- **My World plot** = player's owned land tile grid (currently 20×20 starter; expands by level).
- **Central landmark slot** = one hero monument per land tier (e.g. Starter Tent → Study Pavilion → Trophy Spire).
- **Paths** = deliberate walk lanes (gold-accent edge strips on ground material), not blank grass.
- **Overview camera** = player can see full plot (`O` key in Unity dev) — mirrors reference "see the whole space" composition.
- **Arena instances** = separate Unity scenes at **larger scale** than home plot; circular or oval contest floors with clear spectator ring.

**Scale rule:** Character ~1.7–1.8 m humanoid; doorways ≥ 2.2 m; paths ≥ 3 m wide; landmark height 2×–4× character for silhouette read.

### 3.2 Environment Density

**From references:** Trees, water edges, props, tiered platforms — not empty void.

**WonderRank translation:**

- **Density budget (mobile):** Target 8–15 authored props per starter plot + 3–6 building footprints — not 500 primitives.
- **Prop categories:** study benches, lamp posts, coin fountains, syllabus banners, friend visit pads, streak torches.
- **Vegetation:** stylized trees (2–3 variants), not realistic forest spam.
- **Water/feature zones:** optional reflection pools at high tiers — shader-based, not heavy sim.

> **EXTERNAL PRODUCTION ASSET REQUIRED:** Environment kit (ground tiles, paths, props, trees, water plane materials).

### 3.3 Character-to-World Proportions

**From references:** Character reads small against architecture; camera shows context.

**WonderRank translation:**

- Third-person follow distance **5–7 m** default; overview **fits full plot** in frame.
- Buildings **1.5–2× character height** minimum for gameplay buildings; landmarks taller.
- Camera pivot at upper chest; orbit pitch allows arena read without losing character.

> **EXTERNAL PRODUCTION ASSET REQUIRED:** WonderRankHero humanoid + modular cosmetic slots (see Phase 2C pipeline).

### 3.4 Lighting & Atmosphere

**From references:** Directional sun, rim light, sky gradient, localized glow on rewards.

**WonderRank translation:**

| Zone | Lighting mood |
|---|---|
| **My World (day)** | Warm afternoon sun, soft shadows, slight teal bounce on grass |
| **My World (evening)** | Golden hour optional variant for streak celebrations |
| **Arena (compete)** | Higher contrast, cooler fill, spotlight on contest floor center |
| **Treasure / boss reveal** | Dramatic single key + particles (RN overlay + Unity backdrop) |
| **Friend visit** | Same as host world + subtle nameplate / presence glow |

**Technical:** URP Lit + one directional light + baked/procedural ambient; mobile-friendly (no heavy RT).

> **EXTERNAL PRODUCTION ASSET REQUIRED:** Skybox series (day/evening), post-processing profile (color grading LUT).

### 3.5 Landmarks & Spatial Composition

**WonderRank landmark vocabulary (original):**

| Landmark | Unlock tie | Visual role |
|---|---|---|
| **Starter Tent / Study Shed** | Lv 1 | Spawn anchor, first build |
| **Coin Fountain** | First 100 questions | Economy feedback |
| **Streak Flame** | 7-day streak | Vertical beacon |
| **Quant Obelisk** | Quant boss clear | Topic trophy |
| **Reasoning Bridge** | Reasoning world node | Connects two plot zones |
| **Friend Gate** | Social milestone | Visit queue marker |
| **Arena Portal** | Compete unlock | Scene transition prop |

Landmarks must be **readable silhouettes** from overview camera.

### 3.6 Paths & Navigation

- Primary loop path around plot center — references "yellow path" idea without copying asset.
- Building entrances face path; quiz stations sit **on** path nodes.
- Invisible or low boundary (current walls) replaced later with authored fence/hedge kit.

### 3.7 Player Home / World Design

**From references:** Layered home spaces, exterior showcase, interior peek.

**WonderRank translation:**

- Phase 2: **exterior-first** — buildings are prefab shells with optional interior trigger (load additive scene later).
- Home = **progression billboard** — upgrades visible to visitors.
- Build mode: ghost preview, grid snap, RN catalog overlay (not in-world shop clutter).

### 3.8 Treasure & Reward Presentation

**From references:** Central glow, coin piles, chest moments.

**WonderRank translation:**

- **RN layer:** coin fly, XP burst, combo fire (already spec'd in UI-UX-DESIGN).
- **Unity layer:** short backdrop vignette (treasure alcove prefab) for big unlocks — not full loot cave clone.
- Rewards tied to **exam milestones** (badge pedestals in world).

> **EXTERNAL PRODUCTION ASSET REQUIRED:** Reward VFX pack, pedestal/chest prop set.

### 3.9 Social Multiplayer Feeling

**From references:** Multiple avatars on shared paths, name tags, running together.

**WonderRank translation:**

- Phase 3: 2–8 visitors per world instance; nameplates above head bone; emote wheel.
- Arena: side-by-side spawns, countdown pad, results podium.
- No uncanny crowd density — **quality over count** on mobile.

---

## 4. Zone Art Specs (Original WonderRank)

### 4.1 My World — Starter Plot (Current Unity Phase)

| Element | Target | Current prototype (honest) |
|---|---|---|
| Ground | Styled turf + path tiles | Green plane |
| Buildings | Art-directed prefabs per catalog slug | Colored cubes + roof cube |
| Trees | Stylized prefab | Cylinder + sphere |
| Character | WonderRankHero Mixamo + locomotion | Production model wired; animations polishing |
| Lighting | URP + skybox | Default scene light |
| Landmarks | Authored centerpiece | None yet |

**Do not** add hundreds of primitives to simulate density. **Mark gaps; import kits.**

### 4.2 Arena Hub (Future Scene)

- **Layout:** Circular contest floor, 20–40 m diameter, radial paths, central quiz podium.
- **Camera:** Slightly elevated overview before match; follow during movement sections if any.
- **Identity:** Syllabus-themed banners (Quant, Reasoning, English, GA) — WonderRank original art.

> **EXTERNAL PRODUCTION ASSET REQUIRED:** Arena environment kit + portal prefab.

### 4.3 Locker / Customization (RN + Unity Preview)

- RN: 2D catalog UI (canonical).
- Unity: rotating pedestal preview (reference: customization turntable **principle only**).
- WonderRank UI = dark cinematic RN panels — **not** reference screen layout.

### 4.4 World Map → Level Entry (RN)

- 2D map remains RN (macro progression).
- Entering a node triggers Unity arena or session backdrop when applicable.

---

## 5. Technical Architecture Alignment

Visual direction must map to **data-driven systems** already in codebase:

| System | Visual responsibility |
|---|---|
| `sample-world.json` / `WorldSnapshot` | Placements, land size, tile scale |
| `WorldSceneController` | Spawns ground, buildings, trees, boundaries |
| `BuildingCatalog` slugs | → prefab addressable keys (not primitive cubes) |
| `PlayerCharacter` prefab | Production model drop-in + cosmetic slots |
| `PlayerCameraController` | Follow + arena overview (`O`) |
| `WonderRankBridge` | RN ↔ Unity; no visual logic in bridge |
| RN overlays | Coins, invites, quiz HUD, exam mode |

### 5.1 Asset Pipeline Rules

1. **One WonderRank art bible** — stylized PBR, shared roughness/metallic range.
2. **Modular kits** — ground, paths, walls, props, vegetation.
3. **Prefab registry** — slug → prefab path (extend catalog metadata).
4. **No style mixing** — reject marketplace assets that break silhouette/material rules.
5. **Placeholder policy** — TEMP_* clearly labeled; never ship as "final quality."

### 5.2 EXTERNAL PRODUCTION ASSET REQUIRED (Checklist)

| Category | Status | Notes |
|---|---|---|
| Hero character mesh + rig | ⚠️ Mixamo interim | Replace with WonderRank-original hero when ready |
| Walk / run / idle / jump clips | ⚠️ Mixamo interim | Humanoid retarget pipeline exists |
| Building prefabs (per catalog slug) | ❌ | Replace cubes |
| Tree / prop / path kit | ❌ | Environment art pass |
| Skybox + lighting profile | ❌ | URP setup |
| Landmark monuments | ❌ | Data-driven unlock table |
| Arena environment | ❌ | Separate scene |
| VFX (coins, streak, portal) | ❌ | Mobile-optimized |
| Audio (footsteps, ambient, UI) | ❌ | Phase 4 polish |

---

## 6. What We Will NOT Do in Code

To prevent fake "production quality":

- ❌ Spawn 200+ primitive cubes/trees to mimic density  
- ❌ Copy reference layouts or branded props  
- ❌ Claim Phase 2 prototype is final art  
- ❌ Blend unrelated marketplace assets  
- ❌ Put shop/catalog UI inside Unity world view (RN overlay only)  

Instead:

- ✅ Keep architecture ready for prefab swap  
- ✅ Document every visual gap honestly  
- ✅ Enforce catalog → prefab indirection  
- ✅ Polish camera, movement, spawn, boundaries as **systems**  

---

## 7. Acceptance Checklist (Visual)

Before calling a world milestone "production-presentable":

- [ ] Overview shows full owned plot with readable paths  
- [ ] At least one **original** landmark silhouette identifiable in 2 seconds  
- [ ] Buildings are prefabs — zero default Unity cubes in shipping path  
- [ ] Character locomotion reads walk/run at game speed (feet not sliding)  
- [ ] Lighting: directional + skybox + basic post (not flat gray)  
- [ ] Reward moment has VFX + SFX hook (RN or Unity)  
- [ ] Friend visit: second avatar slot + nameplate (Phase 3)  
- [ ] Performance: stable 30+ FPS on mid-range Android test device  
- [ ] Exam Mode unchanged — no game chrome bleed  

---

## 8. Reference Mood → WonderRank Mood Map

| Reference mood (abstract) | WonderRank equivalent |
|---|---|
| Central crystal / monument | **Streak Flame** or **Topic Obelisk** |
| Circular arena platform | **Compete Arena** floor |
| Cozy layered home | **Land tier expansion** (garden → street) |
| Customization pedestal | **Locker Unity preview** |
| Treasure cavern glow | **Milestone unlock alcove** (short vignette) |
| Open field exploration | **My World plot** + future district tiers |
| Social run together | **Friend visit + arena lobby** |

---

## 9. Document Maintenance

- Update this doc when land tiers, arena template, or asset pipeline changes.
- Link new Unity scenes/prefab folders from [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md).
- Character pipeline: [UNITY-PHASE2C-PLAYER.md](./UNITY-PHASE2C-PLAYER.md).

**Owner intent captured August 24, 2026** — references on file in product discussion; not reproduced in repo.
