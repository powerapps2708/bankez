# WonderRank

**Banking exam prep whose learning progression becomes your personal game world.**

React Native + Expo (app) · **PlayCanvas** (Adventure islands, embedded) · Fastify API  
Test on Expo → Deploy on Google Play Store  
**100% free — no payments, no ads, no subscriptions.**

---

## Build Plan — product surfaces

| Surface | Focus | Rule |
|---|---|---|
| **Learning** | Practice, mocks, exams | Intact; do not break for Adventure work |
| **Adventure** | 7 unlockable 3D islands (Bellwater first) | WonderRank coins + account; PlayCanvas embed |

👉 **[Adventure / PlayCanvas architecture →](./docs/ADVENTURE-ARCHITECTURE.md)**  
👉 **[Gaming overview →](./docs/GAMING-ARCHITECTURE.md)**  
👉 **[Full phase plan →](./docs/PHASE-PLAN.md)**

---

## Two Layers

| Layer | Technology | What it does |
|---|---|---|
| **Education / App** | React Native + Expo | Practice, exams, profile, economy, **Adventure map**, island host chrome |
| **Adventure 3D** | PlayCanvas (embedded) | Islands (Bellwater first), TP exploration — **same WonderRank user/coins** |

**Source of truth:** WonderRank API for identity, coins, island unlocks, rewards. PlayCanvas never has its own login or coin economy.

---

## Documentation Index (v4.0)

| Document | Purpose |
|---|---|
| **[PHASE-PLAN.md](./docs/PHASE-PLAN.md)** | **START HERE** — build order, gates, checklists |
| **[GAMING-ARCHITECTURE.md](./docs/GAMING-ARCHITECTURE.md)** | Current → target architecture, Unity, multiplayer |
| [PRD.md](./docs/PRD.md) | Product specification |
| [MY_WORLD_GAME.md](./docs/MY_WORLD_GAME.md) | MY WORLD game design + controls |
| [UI-UX-DESIGN.md](./docs/UI-UX-DESIGN.md) | App vs game UI modes, Gen Z aesthetic |
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Monorepo, API, RN ↔ Unity bridge |
| [ECONOMY-SPEC.md](./docs/ECONOMY-SPEC.md) | Coins, XP, combo, streak, mastery |
| [QUEST-RULES.md](./docs/QUEST-RULES.md) | Weakness triggers, quest limits |
| [TOPIC-TAXONOMY.md](./docs/TOPIC-TAXONOMY.md) | Skill tree slugs |
| [EDGE-CASES.md](./docs/EDGE-CASES.md) | Network, exam, session failures |
| [ENVIRONMENT.md](./docs/ENVIRONMENT.md) | Dev/staging/prod, Expo vs Dev Client |
| [PROJECT-SCOPE-CONTRACT.md](./docs/PROJECT-SCOPE-CONTRACT.md) | Contract, milestones |

---

## Key Constraints

| Constraint | Rule |
|---|---|
| **Payments** | NONE — ever. No billing SDK. |
| **Fair compete** | Same questions, same time — cosmetics never affect scoring |
| **Exam Mode** | Zero game UI — server + client enforced |
| **Economy** | Server authoritative; idempotency on all submits |
| **Game quality** | Real Unity gameplay — not fake 3D quiz cards |
| **Phasing** | Phase N+1 blocked until Phase N checklist 100% |

---

## For Developers

```
1. PHASE-PLAN.md           → build order (4 phases)
2. GAMING-ARCHITECTURE.md  → Unity direction + current vs target
3. ECONOMY-SPEC.md         → formulas (implement exactly)
4. QUEST-RULES.md          → weakness triggers (implement exactly)
5. ARCHITECTURE.md         → folder structure + bridge plan
6. MY_WORLD_GAME.md        → world game design
7. ENVIRONMENT.md          → Expo Go vs Dev Client
```

**Before gaming code:** Read GAMING-ARCHITECTURE.md §4 (what stays vs what needs Unity).

---

## Local Development

### Prerequisites
- Node.js 20+
- Docker (Postgres + Redis) — or SQLite for quick start
- Expo Go / Dev Client on phone

### First-time setup

```bash
# From repo root
npm install

# API (SQLite default in services/api/.env)
npm run api:db:migrate
npm run api:db:seed
npm run api

# Mobile (separate terminal)
npm run mobile
# or: cd apps/mobile && npx expo start --clear
```

Phone must use laptop LAN IP for API — see `apps/mobile/.env` (`EXPO_PUBLIC_API_URL`).

---

## Emotional Loop

```
LEARN → EARN → CREATE → EXPLORE → SOCIALIZE → COMPETE → ACHIEVE → BUILD MORE
```

Educational foundation stays. The game world grows on top of it.
