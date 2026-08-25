# Bankez — Gaming Architecture & Unity Integration Strategy

| Field | Value |
|---|---|
| **Version** | 1.0 |
| **Status** | Canonical — gaming layer direction (Aug 2026 update) |
| **Related** | [PRD.md](./PRD.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [PHASE-PLAN.md](./PHASE-PLAN.md) · [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) |
| **Last Updated** | August 24, 2026 |

---

## 1. Purpose

This document records the **product direction upgrade** for Bankez gaming:

- The **education / app layer** stays in **React Native + Expo**.
- The **real gameplay layer** (3D character, world, arenas, multiplayer) moves toward **Unity** as the long-term engine.
- Existing educational functionality, economy rules, and backend contracts **must not be removed**.

It also provides the required **CURRENT ARCHITECTURE → NEW ARCHITECTURE** comparison before further gaming implementation.

---

## 2. Core Principle (Unchanged)

```
LEARN → EARN → CREATE → EXPLORE → SOCIALIZE → COMPETE → ACHIEVE → BUILD MORE
```

Banking exam preparation remains the foundation. The game world is the **visible proof of learning effort** — not a replacement for study content.

---

## 3. Two-Layer Product Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1 — EDUCATION / APP (React Native + Expo)                │
│  Auth · Onboarding · Home · Practice · Tests · Exam Mode        │
│  Profile · Analytics · Economy UI · Social entry · Settings     │
│  Question sessions · Boss HUD · Compete lobby · Locker UI       │
└────────────────────────────┬────────────────────────────────────┘
                             │ REST + WebSocket (authoritative)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  BACKEND (Node.js + PostgreSQL + Redis)                         │
│  Users · Coins · XP · Inventory · Progression · Worlds          │
│  Quests · Friends · Arena · Game sessions · Anti-cheat          │
└────────────────────────────┬────────────────────────────────────┘
                             │ Sync payloads (world, character, session)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 2 — GAME WORLD / GAMEPLAY (Unity — target)               │
│  3D character · Movement · Animation · MY WORLD · Arenas        │
│  Building placement (visual) · Roaming · Multiplayer · VFX        │
└─────────────────────────────────────────────────────────────────┘
```

### 3.1 What React Native Owns

| Area | Rationale |
|---|---|
| Authentication & onboarding | Native forms, OTP, deep links |
| All question / test / exam flows | Fast iteration, accessibility, exam credibility |
| Economy & progression UI | Coins, XP, missions, skill tree |
| Social entry points | Friends, invites, notifications |
| Navigation shell | Tabs, modals, settings |
| Locker / catalog UI | 2D inventory management |
| Launching Unity | Embedded module / activity bridge |

### 3.2 What Unity Owns (Target)

| Area | Rationale |
|---|---|
| Third-person character controller | Professional movement feel |
| Animation state machines & blend trees | Idle, walk, run, jump, emotes, victory |
| MY WORLD 3D environment | Explorable land, buildings, props |
| Arena spaces | Themed layouts, obstacles, lighting |
| In-world interactions | Enter building, emote, inspect trophy |
| Multiplayer presence & sync | Player positions, lobby state |
| VFX, camera polish, haptics hooks | Premium game feel |
| Mobile performance tooling | LOD, pooling, Addressables |

### 3.3 What Must NEVER Be Client-Trusted

| Data | Authority |
|---|---|
| Coins earned / spent | Server only |
| XP & level progression | Server only |
| Match scores & winners | Server only |
| Inventory & unlocks | Server only |
| Question sets in compete/arena | Server only |
| Building purchases | Server only (idempotent REST) |

Unity may **display** and **request** actions; the API **validates** all outcomes.

---

## 4. CURRENT ARCHITECTURE → NEW ARCHITECTURE

### 4.1 Summary Table

| Area | Current (Codebase Today) | Target (New Direction) | Action |
|---|---|---|---|
| **Mobile shell** | React Native + Expo SDK 54 | Same | **Keep** |
| **Study / exam flows** | `session.tsx`, practice, exam modules | Same UX modes | **Keep** |
| **Backend** | Fastify + Prisma + PostgreSQL | Same + multiplayer services | **Extend** |
| **Economy** | Server-authoritative `economy.engine` | Same | **Keep** |
| **World map / levels** | 2D map → quiz sessions | Same macro progression + Unity arenas | **Keep + bridge** |
| **MY WORLD 3D** | R3F + Three.js procedural meshes | Unity explorable world | **Replace gradually** |
| **Character** | Blocky procedural `GameCharacter.tsx` | Rigged 3D model + animation controller | **Unity + asset pipeline** |
| **Build / place** | REST `POST /my-world/place` + R3F preview | RN catalog + Unity placement UX | **Refactor UI split** |
| **Locker / cosmetics** | Layer-based 2D + API | Data-driven 3D cosmetic slots | **Extend schema + Unity** |
| **Arena** | REST lobby API; UI redirects to My World | Unity arena scene + lobby sync | **Build Unity + wire API** |
| **Compete** | REST async challenges | Same + live spectator in Unity (later) | **Keep REST; add realtime** |
| **Multiplayer** | Documented Phase 2 WebSocket; not implemented | Unity Netcode / NGO / custom + gateway | **New infrastructure** |
| **Chat** | Spec only | World/party/friend chat w/ moderation | **Backend + RN overlay** |
| **Assets** | PNG catalog, empty GLB folder | Blender → Unity Addressables pipeline | **New pipeline** |
| **Performance** | R3F `useFrame` kinematic controller | Unity LOD, pooling, mobile tiers | **Engine-native tooling** |

### 4.2 What Can Stay (Do Not Destroy)

| Component | Location | Notes |
|---|---|---|
| Question pool & sessions | `services/api` modules | Shared across all modes |
| Game mode engine | `game-mode.engine.ts` | Boss HP, survival, speed-run configs |
| Economy & reward rules | `economy.engine.ts`, `reward_rules` | Single source of truth |
| My World backend | `my-world.routes.ts` | Placements, catalog, visit, privacy |
| Character / locker API | `character.routes.ts` | Extend for 3D cosmetic IDs |
| Arena / compete REST | `arena.routes.ts`, `compete.routes.ts` | Lobby lifecycle stays server-side |
| World progression map | `worlds.routes.ts` | Macro worlds (Quant City, etc.) |
| RN educational screens | `apps/mobile/app/*` | Exam Mode isolation preserved |
| Shared types / schemas | `packages/shared-*` | Add Unity bridge DTOs here |

### 4.3 What Needs Refactoring

| Component | Why | Approach |
|---|---|---|
| `components/world3d/*` (R3F) | Prototype quality; not AAA target | Maintain as **dev prototype** until Unity MVP; then deprecate |
| `MyWorldGame.tsx` barrel | Platform split web/native | Bridge launches Unity module instead |
| `app/arena.tsx` | Redirect stub | Real arena entry → Unity scene |
| Character representation | Flat layers vs 3D rig | Cosmetic schema → Unity addressable keys |
| `BuildingMesh.tsx` | Procedural boxes | Unity prefabs from art pipeline |
| Feature flags | 3-phase gating | 4-phase gaming flags (see PHASE-PLAN) |

### 4.4 What Needs Unity (New Work)

| Deliverable | Priority |
|---|---|
| Unity project in monorepo (`apps/unity/` or `packages/game-client/`) | P0 — scaffold |
| RN ↔ Unity bridge (expo dev client / native module) | P0 |
| Character controller + animation state machine | P0 |
| MY WORLD scene loader (read placement JSON from API) | P0 |
| Camera rig (third-person follow) | P0 |
| Arena scene template | P1 |
| Multiplayer player sync | P2 |
| Addressables / asset streaming | P1 |
| VFX & audio hooks | P2 |

### 4.5 What Needs Backend (New / Extended)

| Deliverable | Priority |
|---|---|
| WebSocket gateway (presence, chat, live compete strip) | P2 |
| World visit sessions (who is in whose world) | P2 |
| Invite system (world / arena) | P2 |
| Match result validation hardening | P1 |
| Cosmetic catalog v2 (3D asset keys, rarity, slots) | P1 |
| Friend graph + block/report | P2 |
| Message moderation queue | P2 |

### 4.6 What Needs 3D Assets & Animation (New)

| Category | Tooling | Notes |
|---|---|---|
| Character base mesh + rig | Blender / Maya | Single cohesive Bankez art direction |
| Hair, outfits, armor, FX | Modular attachments | Data-driven slot system |
| Animations | Unity Animator + blend trees | idle, walk, run, sprint, jump, emote, victory |
| Buildings & props | Blender → Unity prefabs | Match `BuildingCatalog` slugs |
| Environment kits | Modular tiles | Land tier expansion |
| VFX | Unity Particle System / VFX Graph | Mobile-optimized |
| Audio | FMOD or Unity Audio | SFX + music stems |

**Do not** mix random marketplace assets with inconsistent styles.

**Canonical art bar:** [BANKEZ-VISUAL-ART-DIRECTION.md](./BANKEZ-VISUAL-ART-DIRECTION.md) — references are inspiration only; Bankez original identity, landmark vocabulary, and **EXTERNAL PRODUCTION ASSET REQUIRED** checklist.

### 4.7 What Remains React Native

Everything in Layer 1 (§3.1) plus:

- Overlays on Unity (coins toast, invite modal, report/block)
- Push notification handling
- Deep links into world / arena / challenge
- Exam Mode (100% RN — no Unity)

---

## 5. Current Implementation Status (Honest)

> **Do not over-promise.** The codebase today is an early hybrid, not a shipped AAA game.

| Feature | Status | Quality |
|---|---|---|
| Practice / Exam / Missions | ✅ Implemented | Production-oriented |
| World map → level sessions | ✅ Implemented | 2D + quiz HUD |
| Game mode engine (boss, survival, etc.) | ✅ Backend + session UI | Functional |
| MY WORLD backend | ✅ Implemented | Server authoritative |
| MY WORLD 3D (R3F) | ⚠️ Prototype | Procedural blocks, kinematic movement |
| 3D character | ⚠️ Placeholder | Box geometry, no GLB, no mocap |
| Locker / cosmetics | ✅ API + 2D UI | Layer keys, not 3D rig slots |
| Compete (friend challenge) | ✅ REST flow | Async, not live multiplayer |
| Arena | ⚠️ API only | No dedicated Unity/R3F arena UI |
| World visit | ⚠️ API exists | Not full 3D visitor experience |
| WebSocket / realtime | ❌ Not built | Spec only |
| Unity integration | ❌ Not started | **Required for target quality** |
| Chat / moderation | ❌ Not built | Spec in PRD §19 |

The existing R3F stack (`docs/MY_WORLD_GAME.md`) remains useful for **rapid prototyping** and **API validation** until Unity MVP replaces it.

---

## 6. React Native ↔ Unity Integration Strategy

> Inspect before coding. Exact package TBD after Unity scaffold spike.

### 6.1 Recommended Pattern

```
RN Screen (my-world.tsx)
  → fetch GET /my-world (placements, character, coins)
  → pass JSON payload to Unity via bridge
  → Unity loads scene, renders world
  → user actions (place building, enter arena) → bridge event → RN → REST API
  → server validates → updated payload → Unity refresh
```

### 6.2 Bridge Responsibilities

| Direction | Payload examples |
|---|---|
| RN → Unity | `WorldSnapshot`, `CharacterLoadout`, `SessionConfig`, `FeatureFlags` |
| Unity → RN | `NavigateToPractice`, `PlacementRequested`, `ArenaInvite`, `Error` |
| Both | Auth token (short-lived), user id, API base URL |

Use `@bankez/shared-types` for bridge DTOs — never ad-hoc JSON.

### 6.3 Integration Options (Evaluate in Spike)

| Option | Pros | Cons |
|---|---|---|
| **react-native-unity** (community) | Faster embed | Maintenance risk, Expo compatibility |
| **Custom native module** (Dev Client) | Full control | More native work |
| **Unity as Activity** (Android) | Clean lifecycle | iOS out of scope anyway |

**Decision gate:** Phase 2 Week 1 — Unity embed spike on Expo Dev Client APK.

### 6.4 Session Boundaries

| Screen | Engine |
|---|---|
| Exam Mode | RN only |
| Practice / Mission question UI | RN only |
| MY WORLD explore / build | Unity |
| Arena gameplay | Unity (questions may overlay in RN or Unity UI) |
| Locker preview | RN catalog + optional Unity preview viewport |

---

## 7. Multiplayer Architecture (Target)

### 7.1 Requirements

- Invite friends to world / arena
- Roam together in explorable space
- Locked / invite-only arenas
- Same questions, same time, same rules (server authoritative)
- Reconnection & anti-cheat for competitive modes

### 7.2 Recommended Evaluation (Phase 3)

| Layer | Candidates |
|---|---|
| Transport | WebSocket gateway in `services/api` or dedicated realtime service |
| Unity networking | Unity Netcode for GameObjects, NGO, or Photon Fusion (mobile eval) |
| Room model | World instance = room; arena = sub-room |
| Authority | Server validates scores; Unity syncs presentation only |

### 7.3 Phased Multiplayer Rollout

| Stage | Capability |
|---|---|
| **Now** | Async REST compete & arena lobbies |
| **Phase 3a** | Presence (who's online / in world) |
| **Phase 3b** | Positional sync in visitor worlds |
| **Phase 3c** | Live arena matches + spectator |
| **Phase 3d** | World chat with moderation |

Do **not** fake multiplayer with local-only UI state.

---

## 8. Character System (Data-Driven Target)

### 8.1 Cosmetic Slots

```
face, skin, eyes, eyebrows, nose, mouth, hair,
outfit, armor, accessories[], effects[], emotes[]
```

Each catalog item:

```typescript
{
  id: string;
  slot: CosmeticSlot;
  assetKey: string;       // Unity Addressable key
  rarity: 'starter' | 'bronze' | 'silver' | 'gold' | 'epic' | 'legendary';
  unlockType: 'coins' | 'achievement' | 'boss' | 'event';
  coinPrice?: number;
}
```

### 8.2 Animation States (Unity)

| State | Triggers |
|---|---|
| Idle | Default grounded |
| Walk / Run / Sprint | Move magnitude + sprint flag |
| Jump / Land | Grounded transitions |
| Interact | Near interactable |
| Emote | User selected |
| Celebrate / Defeat | Session outcome |
| Victory | Boss / compete win |

Use blend trees + smooth transitions. No robotic snapping.

### 8.3 Fairness Reminder

Cosmetics and armor **never** modify: accuracy, time, hints, negative marking, question difficulty, or reward multipliers in competitive modes.

---

## 9. Performance Standards (Mobile)

| Technique | Unity target |
|---|---|
| LOD groups | Character + buildings |
| Texture compression | ASTC / ETC2 per platform |
| Draw call batching | URP + GPU instancing for props |
| Object pooling | VFX, UI damage numbers, projectiles |
| Addressables | Stream buildings & cosmetics |
| Scene management | Load/unload land tiers |
| Target frame rate | 60fps mid-range Android; 30fps fallback tier |
| Memory budget | TBD per device tier — profile in Phase 2 |

---

## 10. Asset Pipeline

```
Art (Blender) → Unity Prefab → Addressables Group → Catalog slug mapping
Audio → Unity AudioMixer → Mobile compression
VFX → Prefab pool → Trigger from game events
```

### 10.1 Repository Folders (Target)

```
apps/unity/BankezGame/
├── Assets/
│   ├── Characters/
│   ├── Animations/
│   ├── Environments/
│   ├── Buildings/
│   ├── Props/
│   ├── VFX/
│   ├── Audio/
│   ├── UI/              # In-world HUD only
│   └── Addressables/
packages/game-bridge/      # RN ↔ Unity TypeScript types + native glue
apps/mobile/assets/        # 2D only — not 3D game assets
```

---

## 11. Four-Phase Gaming Roadmap

| Phase | Name | Gaming deliverables |
|---|---|---|
| **1** | Education + foundations | RN app, economy, world map sessions, My World **API**, R3F **prototype**, locker |
| **2** | Real 3D world | Unity embed, character rig, MY WORLD scene, build UX, arena template |
| **3** | Multiplayer + social | Visit worlds together, invites, chat, live arena, WebSocket gateway |
| **4** | Scale + polish | 100+ levels content, advanced building, events, performance hardening, Play Store |

Full checklists: [PHASE-PLAN.md](./PHASE-PLAN.md)

---

## 12. Incremental Implementation Order

1. **Document & align** (this file + PRD/ARCHITECTURE updates) ✅
2. **Freeze R3F prototype** — fix bugs only; no major R3F investment
3. **Unity scaffold + RN bridge spike** (Dev Client APK)
4. **Load existing `GET /my-world` JSON in Unity**
5. **Replace R3F entry with Unity module** behind feature flag
6. **Character MVP** — one rig, walk/run/jump
7. **Arena scene + REST lobby wiring**
8. **Multiplayer spike** — 2 clients in same world
9. **Deprecate R3F** when Unity parity reached

---

## 13. Anti-Patterns (Explicitly Rejected)

| Anti-pattern | Why |
|---|---|
| Quiz screens styled as "games" with no gameplay | Violates product direction |
| Fake 3D (static images + parallax only) | Misleading; document as placeholder only |
| Client-side coin grants | Cheatable |
| Cosmetic stat boosts in compete | Breaks "LOOK DIFFERENT. PLAY EQUAL." |
| Global unmoderated chat | Safety risk |
| Paid loot boxes | Out of scope + policy |
| Building entire AAA game in RN + R3F | Wrong tool for target quality |

---

*End of Gaming Architecture Document*
