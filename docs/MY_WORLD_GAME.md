# MY WORLD — Game Design Document

WonderRank **MY WORLD** is each player's personal explorable 3D space — built with coins earned through learning, customized over time, and shared with friends.

| Field | Value |
|---|---|
| **Version** | 2.0 |
| **Status** | Canonical game design — updated for Unity direction |
| **Related** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) · [PRD.md](./PRD.md) §18–19 |

---

## 1. Product Role

MY WORLD is **not** a decoration screen or static profile. It is:

- **Creative space** — express personality through builds
- **Trophy room** — achievements visible as landmarks
- **Social profile** — friends visit and explore
- **Progression showcase** — proof of study effort

```
QUESTIONS → CORRECT → COINS → BUILD → SHOW FRIENDS → COMPETE → EXPAND
```

---

## 2. Engine Strategy

| Stage | Engine | Purpose |
|---|---|---|
| **Now (Phase 1 prototype)** | Three.js + React Three Fiber | API validation, movement tuning, build flow |
| **Target (Phase 2+)** | **Unity** | Production 3D world, character, arenas, multiplayer |

The R3F prototype lives in `apps/mobile/components/world3d/`. Do **not** treat it as final game quality.

**Visual target (Unity):** [WONDERRANK-VISUAL-ART-DIRECTION.md](./WONDERRANK-VISUAL-ART-DIRECTION.md)

---

## 3. Current Prototype (R3F — Phase 1)

### Tech

| Layer | Choice |
|-------|--------|
| App shell | Expo + React Native + expo-router |
| 3D (prototype) | Three.js + `@react-three/fiber` (+ native on phone) |
| Backend | Fastify + Prisma (`GET/POST /my-world`) |

### Controls (prototype)

| Zone | Action |
|------|--------|
| Left stick **MOVE** | Walk (camera-relative) |
| **JUMP** | Single jump |
| **RUN** (hold) | Sprint |
| **SIT** | Toggle sit |
| Right pad **LOOK** | Rotate camera |
| **Build** | Shop + tap ground to place |
| **Quiz / Enter** | Near station or building |

Web: WASD + mouse also supported for dev testing.

### Prototype limitations (honest)

- Blocky procedural character — not rigged 3D
- Procedural building meshes — not art-directed prefabs
- Kinematic movement — no professional animation blending
- No multiplayer presence
- No arena scene (API exists; UI stub)

---

## 4. Target Experience (Unity — Phase 2+)

### 4.1 World Progression

| Player Level | Land Evolution |
|---|---|
| Lv 1 | Starter plot |
| Lv 5 | Starter house |
| Lv 10 | Expanded garden |
| Lv 15 | Personal street |
| Lv 20 | Neighborhood |
| Lv 30 | District |
| Lv 40+ | Advanced city |

### 4.2 Learning → Building

| Achievement | World Unlock Example |
|---|---|
| 100 questions solved | Room expansion |
| 500 questions | House upgrade |
| Quant boss defeated | Quant landmark |
| 25 friend wins | Challenger Arena |
| 30-day streak | Flame fountain |

### 4.3 Roaming (no forced quiz)

Players can: walk, run, explore, emote, inspect trophies, visit friends, show builds — without immediately starting a question session.

### 4.4 Personal Arena

Inside each world: customizable arena with privacy modes:

- **OPEN** · **FRIENDS ONLY** · **INVITE ONLY** · **LOCKED**

Owner invites friends → lobby → same questions → most coins wins → return to world.

### 4.5 Social Visit

```
Enter Rahul's World → roam 3D → see buildings & trophies → chat → arena
```

Not a static profile page. Real spatial exploration (Unity + Phase 3 multiplayer sync).

---

## 5. Character (Unity Target)

Proper **rigged 3D character** with data-driven cosmetics:

- Face, hair, outfits, armor, accessories, effects, emotes
- Animation states: idle, walk, run, sprint, jump, land, interact, celebrate, victory, defeat
- Blend trees + smooth transitions — never robotic

Cosmetics **never** affect question difficulty, time, or competitive scoring.

---

## 6. Game Modes in World / Arena

Modes use the shared backend `game-mode.engine` — presented inside arena/world context:

| Mode | Feel |
|---|---|
| Speed Run | Timed pressure |
| Survival | Shields, tension |
| Boss Battle | HP bar, hit VFX, victory sequence |
| Treasure Hunt | Keys, paths, vaults |
| Friend Challenge | Fair compete — same questions |

These must be **playable game sessions**, not cards that look like games.

---

## 7. Performance (Mobile)

Unity target:

- LOD on characters and buildings
- Compressed textures (ASTC/ETC2)
- Addressables for streaming buildings/cosmetics
- Object pooling for VFX
- 60fps target on mid-range Android; graceful 30fps tier

---

## 8. Asset Pipeline

```
Blender (models) → Unity prefabs → Addressables → catalog slug mapping
Professional animation clips → Animator Controller → cosmetic slots
```

Single cohesive **WonderRank art direction** — no random mixed marketplace styles.

Folder target: `apps/unity/WonderRankGame/Assets/{Characters,Buildings,Environments,VFX,Audio}`

---

## 9. Architecture (Prototype Files)

```
MyWorldGame.native.tsx / .web.tsx   Entry + Canvas (prototype)
game/WorldScene.tsx                 Scene graph
game/PlayerController.kinematic.tsx Movement + camera
game/GameHUD.web.tsx                Joystick, jump, run, sit
GameCharacter.tsx                   Blocky avatar (placeholder)
BuildingMesh.tsx                    Procedural buildings
worldCoords.ts                      Grid ↔ world coordinates
```

Unity replaces this stack incrementally — see GAMING-ARCHITECTURE.md §12.

---

## 10. Run Prototype (Development)

```bash
npm run api                    # from repo root
cd apps/mobile && npx expo start --clear   # phone primary
```

Phone API URL: set `EXPO_PUBLIC_API_URL` to laptop LAN IP (not `localhost`).

---

## 11. Roadmap Checklist

| Item | Phase |
|---|---|
| R3F explore + build + API | 1 ✅ prototype |
| Unity embed + bridge | 2 |
| Rigged character + animations | 2 |
| Arena scene | 2 |
| Multiplayer visit + chat | 3 |
| Land tiers + 100+ levels content | 4 |

---

*End of MY WORLD Game Design Document*
