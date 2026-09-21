# Technical Architecture Document
## WonderRank — Banking Exam Prep as a Personal Game World

| Field | Value |
|---|---|
| **Version** | 4.1 |
| **Stack** | React Native + Expo (app) · **PlayCanvas** (Adventure 3D islands) · API |
| **Backend** | Node.js + PostgreSQL + Redis |
| **Gaming Strategy** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) · [ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md) |
| **Testing** | Expo Dev Client → EAS Preview APK |
| **Deployment** | EAS Build → Google Play Store |
| **Payments** | **NONE — No billing SDK. App is 100% free.** |
| **Build Plan** | [PHASE-PLAN.md](./PHASE-PLAN.md) |
| **Last Updated** | September 9, 2026 |
| **Status** | Canonical Technical Specification |

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│              LAYER 1 — REACT NATIVE + EXPO (App)                  │
│  Auth · Practice · Exam · Profile · Economy UI · Navigation       │
│  Adventure Island Map · Island host chrome · Locker               │
└──────────────────────────┬───────────────────────────────────────┘
                           │ HTTPS REST (+ short adventure session)
┌──────────────────────────▼───────────────────────────────────────┐
│                     API (Node.js — Modular Monolith)              │
│  /modules/* — questions, economy, adventure, worlds, etc.         │
└──────────────────────────┬───────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┬─────────────────┐
        ▼                  ▼                  ▼                 ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌──────────────┐
│  PostgreSQL   │  │     Redis     │  │   Firebase    │  │  WebSocket   │
│  (Prisma ORM) │  │ Cache/Leader  │  │ Auth/Push/    │  │ Phase 3+     │
└───────────────┘  └───────────────┘  └───────────────┘  └──────────────┘

┌──────────────────────────────────────────────────────────────────┐
│     LAYER 2 — PLAYCANVAS (Adventure islands — embedded)           │
│  Bellwater first · TP character · Worlds · No separate economy    │
│  Hosted build in WebView/iframe · WonderRank validates coins/unlocks  │
└──────────────────────────────────────────────────────────────────┘
```

> **Adventure (canonical):** [ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md). Learning layer stays RN + API. PlayCanvas is the 3D Adventure runtime inside WonderRank — not a separate product.

### 1.1 React Native ↔ PlayCanvas Adventure Bridge

| Concern | Owner |
|---|---|
| Island map / unlock with coins | RN + `POST /v1/adventure/islands/:id/unlock` |
| Launch island | RN host → WebView/iframe PlayCanvas build |
| Session bootstrap | API short-lived adventure session (same WonderRank user) |
| Coins / rewards | API only (`spendCoins` / `awardEconomy`) |
| Questions / exam | RN only |

### 1.2 Core Principles

| # | Principle | Rule |
|---|---|---|
| 1 | **Organized by domain** | One module = one folder = one responsibility |
| 2 | **Questions are shared** | Single pool for Practice, Mission, Game, Exam, Compete, Arena |
| 3 | **Economy is data-driven** | All coin/XP values in `reward_rules` / economy engine — never hardcoded only in UI |
| 4 | **Exam Mode is isolated** | `sessionType: 'exam'` → zero economy events |
| 5 | **Fair compete is server-side** | Server generates immutable `question_ids[]` |
| 6 | **No API overload** | Aggregate endpoints, pagination, caching — see §8 |
| 7 | **Zero payments** | No billing SDK in dependencies — ever |
| 8 | **Phase-gated build** | Feature flags per phase — see §12 |
| 9 | **Adventure 3D in PlayCanvas** | Embedded in WonderRank; same account/coins; modular islands |
| 10 | **Client never trusted for rewards** | Coins, XP, unlocks validated server-side |

---

## 2. Repository Structure (Monorepo)

```
wonderrank/
├── apps/
│   ├── mobile/                    # Expo React Native app (Layer 1)
│   ├── unity/                     # Unity game project (Layer 2 — Phase 2+)
│   └── admin/                     # Next.js CMS
├── packages/
│   ├── shared-types/              # TypeScript types shared client ↔ server ↔ Unity bridge
│   ├── shared-schemas/            # Zod schemas shared client ↔ server
│   ├── game-bridge/               # RN ↔ Unity bridge types + native glue (Phase 2)
│   └── api-client/                # Typed API client (optional)
├── services/
│   └── api/                       # Node.js backend
├── docs/                          # All specification documents
├── scripts/
│   ├── seed/                      # Database seed scripts
│   ├── ci/                        # CI checks (no-payment audit, etc.)
│   └── deploy/                    # EAS + Play Store scripts
├── .github/workflows/             # CI: lint, test, typecheck, EAS trigger
├── package.json                   # Workspace root
└── turbo.json                     # Turborepo (optional) or npm workspaces
```

---

## 3. Mobile App Structure (`apps/mobile/`)

```
apps/mobile/
├── app/                           # Expo Router — screens ONLY (no logic)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── otp.tsx
│   │   └── onboarding/
│   │       ├── exam.tsx
│   │       ├── subjects.tsx
│   │       └── character.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── home.tsx               # Phase 1 v1 → Phase 2 v2
│   │   ├── practice.tsx
│   │   ├── tests.tsx
│   │   ├── compete.tsx            # Phase 2
│   │   └── games.tsx              # Phase 2
│   ├── question/
│   │   └── [sessionId].tsx        # Mode-aware question screen
│   ├── exam/
│   │   ├── [testId]/start.tsx
│   │   ├── [testId]/session.tsx
│   │   └── [testId]/results.tsx
│   ├── quest/[questId].tsx
│   ├── skills/[subject].tsx
│   ├── world/
│   │   ├── map.tsx                # Phase 2
│   │   ├── my-world.tsx           # Phase 2
│   │   └── visit/[userId].tsx     # Phase 2
│   ├── arena/[worldId].tsx        # Phase 2
│   ├── challenge/                 # Phase 2
│   └── profile/
│       ├── index.tsx
│       ├── locker.tsx             # Phase 2
│       ├── achievements.tsx
│       ├── bookmarks.tsx
│       └── settings.tsx
│
├── components/                    # UI components ONLY — no API calls
│   ├── ui/                        # Button, Input, Card, Sheet, Toast
│   ├── character/                 # CharacterRenderer, LayerStack
│   ├── question/                  # QuestionScreen, OptionButton, Timer
│   ├── economy/                   # CoinCounter, XPBar, ComboIndicator
│   ├── skills/                    # SkillTree, SkillNode
│   ├── world/                     # WorldMap, LevelNode, BuildingTile
│   ├── game/                      # BossHP, Shields, TreasureChest
│   └── social/                    # ChatBubble, PresenceAvatar
│
├── engines/                       # Pure business logic — NO React, NO fetch
│   ├── economyEngine.ts           # Coin/XP/combo calculations
│   ├── questEngine.ts             # Quest progress logic
│   ├── examEngine.ts              # Exam scoring, negative marking
│   ├── gameModeEngine.ts          # Speed/Survival/Boss/Treasure rules
│   ├── competeEngine.ts           # Fair scoring helpers
│   └── sessionEngine.ts           # Session state machine
│
├── services/                      # ALL API calls go here
│   ├── apiClient.ts               # Axios instance, interceptors, auth header
│   ├── authService.ts
│   ├── homeService.ts             # GET /home — single aggregate call
│   ├── practiceService.ts
│   ├── examService.ts
│   ├── missionService.ts
│   ├── economyService.ts
│   ├── skillService.ts
│   ├── questService.ts
│   ├── worldService.ts            # Phase 2
│   ├── characterService.ts        # Phase 2
│   ├── competeService.ts          # Phase 2
│   ├── myWorldService.ts          # Phase 2
│   └── socialService.ts           # Phase 2
│
├── stores/                        # Zustand — client UI state only
│   ├── authStore.ts
│   ├── characterStore.ts
│   ├── sessionStore.ts            # Active question session, combo
│   └── uiStore.ts                 # Modals, visual mode
│
├── hooks/                         # React hooks wrapping services/stores
│   ├── useHome.ts
│   ├── useQuestionSession.ts
│   ├── useEconomy.ts
│   └── useFeatureFlag.ts
│
├── schemas/                       # Zod — re-export from packages/shared-schemas
├── types/                         # TypeScript — re-export from packages/shared-types
├── constants/
│   ├── colors.ts                  # Design tokens
│   ├── featureFlags.ts            # Phase gates
│   └── config.ts                  # API URL, cache times
├── utils/
│   ├── formatting.ts
│   ├── storage.ts                 # MMKV helpers
│   └── offlineQueue.ts
├── assets/
│   ├── character/                 # Layer SVGs/PNGs by category
│   ├── worlds/                    # Map backgrounds (lazy loaded)
│   ├── buildings/                 # Phase 2
│   ├── lottie/                    # Phase 3 polish
│   └── sounds/                    # Phase 3 polish
├── app.config.ts
├── eas.json
└── package.json
```

### 3.1 Mobile Code Rules

```
✅ Screens (app/) → only compose components + hooks
✅ Components → only render props, no fetch
✅ Services → only API calls, return typed data
✅ Engines → pure functions, fully unit tested
✅ Stores → UI state only, not server cache (use TanStack Query for that)
❌ Never fetch in a component
❌ Never put business logic in a screen file
❌ Never duplicate types — use packages/shared-types
```

---

## 4. Backend Structure (`services/api/`)

```
services/api/
├── src/
│   ├── main.ts                    # App bootstrap
│   ├── app.module.ts              # Root module
│   │
│   ├── modules/                   # One folder per domain
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.module.ts
│   │   │   └── dto/
│   │   ├── users/
│   │   ├── questions/             # Phase 1
│   │   ├── practice/              # Phase 1
│   │   ├── exams/                 # Phase 1
│   │   ├── missions/              # Phase 1
│   │   ├── economy/               # Phase 1
│   │   ├── skills/                # Phase 1
│   │   ├── quests/                # Phase 1
│   │   ├── home/                  # Phase 1 — aggregate endpoint
│   │   ├── worlds/                # Phase 2
│   │   ├── game-modes/            # Phase 2
│   │   ├── character/             # Phase 2
│   │   ├── achievements/          # Phase 2
│   │   ├── challenges/            # Phase 2
│   │   ├── friends/               # Phase 2
│   │   ├── my-world/              # Phase 2
│   │   ├── social/                # Phase 2
│   │   ├── arena/                 # Phase 2
│   │   └── admin/                 # Phase 1 v1 → Phase 2 v2
│   │
│   ├── engines/                   # Server-side business logic
│   │   ├── economy.engine.ts
│   │   ├── quest.engine.ts
│   │   ├── exam.engine.ts
│   │   ├── game-mode.engine.ts
│   │   └── compete.engine.ts
│   │
│   ├── gateway/                   # Phase 2 — WebSocket
│   │   ├── world.gateway.ts
│   │   ├── arena.gateway.ts
│   │   └── challenge.gateway.ts
│   │
│   ├── common/
│   │   ├── guards/                # JWT auth guard
│   │   ├── filters/               # Error handling
│   │   ├── interceptors/          # Response wrapper
│   │   ├── pipes/                 # Validation
│   │   └── decorators/
│   │
│   └── config/
│       ├── database.config.ts
│       ├── redis.config.ts
│       └── firebase.config.ts
│
├── prisma/
│   ├── schema.prisma              # Single schema file, organized by section
│   └── migrations/
│       ├── 001_all_tables/          # ALL tables — Phase 1 + Phase 2
│       ├── 002_seed_data/           # reward_rules, skill_nodes, cosmetics
│       └── 003_indexes/             # Performance indexes (optional Phase 2)
│
├── test/
│   ├── unit/engines/
│   └── integration/modules/
│
└── package.json
```

### 4.1 Backend Code Rules

```
✅ Controller → route + validation only
✅ Service → orchestration, calls engine + repository
✅ Engine → pure business logic, unit tested
✅ Prisma → data access only in service/repository layer
✅ DTO → all inputs validated with Zod/class-validator
❌ Never put business logic in controller
❌ Never raw SQL outside Prisma (unless performance-critical with comment)
```

---

## 5. Database Schema Organization

Schema defined in `prisma/schema.prisma` with comment sections:

```prisma
// ═══════════════════════════════════════
// SECTION 1: USERS & AUTH (Phase 1)
// ═══════════════════════════════════════
// users, characters, cosmetics, user_inventory

// ═══════════════════════════════════════
// SECTION 2: ECONOMY (Phase 1)
// ═══════════════════════════════════════
// reward_rules, currency_ledger, user_levels

// ═══════════════════════════════════════
// SECTION 3: QUESTIONS & CONTENT (Phase 1)
// ═══════════════════════════════════════
// questions, bookmarks

// ═══════════════════════════════════════
// SECTION 4: LEARNING SESSIONS (Phase 1)
// ═══════════════════════════════════════
// daily_missions, mock_tests, test_attempts, game_sessions

// ═══════════════════════════════════════
// SECTION 5: SKILLS & QUESTS (Phase 1)
// ═══════════════════════════════════════
// skill_nodes, skill_mastery, quest_templates, user_quests

// ═══════════════════════════════════════
// SECTION 6: WORLDS & GAMES (Phase 2)
// ═══════════════════════════════════════
// worlds, levels, bosses, game_modes, treasure_challenges, user_level_progress

// ═══════════════════════════════════════
// SECTION 7: CHARACTER & ACHIEVEMENTS (Phase 2)
// ═══════════════════════════════════════
// achievements, user_achievements

// ═══════════════════════════════════════
// SECTION 8: SOCIAL & MY WORLD (Phase 2)
// ═══════════════════════════════════════
// friendships, challenges, building_catalog, world_layouts,
// world_invites, world_sessions, world_messages, arenas, arena_sessions
```

### 5.1 Migration Rules

```
✅ Migration 001: CREATE all tables (Phase 1 + Phase 2) — empty Phase 2 tables OK
✅ Migration 002: Seed data (reward_rules, skill_nodes, starter cosmetics)
✅ Migration 003+: Indexes, constraints, data patches only
✅ Seed scripts separate from migrations
❌ Never break migration chain
❌ Never manual DB edits in production
❌ Do NOT split Phase 2 tables into a later migration — schema complete in 001
```

---

## 6. API Design — Organized by Phase

### 6.1 Phase 1 Endpoints

| Group | Endpoints | Notes |
|---|---|---|
| **Auth** | `POST /auth/verify-otp`, `/refresh`, `/logout` | Firebase → JWT |
| **Home** | `GET /home` | **Single aggregate** — player, mission, quest, streak, stats |
| **Practice** | `GET /practice/topics`, `POST /practice/session`, `POST /practice/session/:id/submit` | Paginated |
| **Exam** | `GET /tests`, `POST /tests/:id/start`, `POST /tests/:id/submit`, `GET /tests/:id/review` | No economy |
| **Mission** | `GET /missions/today`, `POST /missions/submit` | Daily + streak |
| **Economy** | `GET /economy/balance`, `GET /economy/ledger?page=1` | Paginated ledger |
| **Skills** | `GET /skills/tree/:subject`, `GET /skills/recommendations` | |
| **Quests** | `GET /quests/active`, `POST /quests/:id/start`, `POST /quests/:id/submit` | |
| **User** | `GET /users/me`, `PATCH /users/me`, bookmarks CRUD | |
| **Admin** | Questions CRUD, import, mission schedule | |

### 6.2 Phase 2 Endpoints (Added)

| Group | Endpoints |
|---|---|
| **Worlds** | `GET /worlds/map`, `GET /levels/:id`, `POST /levels/:id/submit` |
| **Game** | `POST /game-sessions/start`, `POST /game-sessions/:id/submit` |
| **Character** | `GET /character/me`, `GET /locker`, `POST /locker/equip/:id`, `POST /locker/purchase/:id` |
| **Compete** | `POST /challenges`, join, start, answer, submit, leaderboard |
| **Friends** | CRUD + block/report |
| **My World** | `GET /my-world`, `POST /my-world/place`, layout CRUD, visit |
| **Social** | Invites, join/leave, chat, reactions |
| **Arena** | Config, session, ready, start, submit |
| **Admin v2** | Worlds, levels, cosmetics, buildings, quests, rewards |

### 6.3 Home Aggregate Response (Phase 1)

See [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) §8 for field definitions.

```json
GET /home
{
  "player": { "level": 12, "xp": 840, "xpToNext": 1000, "coins": 1240, "streak": 7 },
  "character": { "equippedLayers": {...} },
  "dailyMission": {
    "id": "...",
    "title": "CRACK 10 PYQs",
    "progress": 6,
    "total": 10,
    "completed": false,
    "rewards": { "coins": 100, "xp": 120 }
  },
  "activeQuest": {
    "id": "...",
    "type": "weakness",
    "title": "PROBABILITY VAULT",
    "progress": 2,
    "total": 5,
    "rewards": { "coins": 50, "xp": 100 }
  },
  "skillsToLevelUp": [{ "topic": "probability", "mastery": 42, "questId": "..." }],
  "stats": { "questionsToday": 14, "accuracy": 78 }
}
```

**UI rule:** Show dailyMission if incomplete; else show activeQuest. Not both as duplicate cards.

**One call. No waterfall.** Client cache: stale 30s, refetch on focus.

---

## 7. Session Type System (Critical — Prevents Bugs)

Every question session has a `sessionType` enforced client + server:

```typescript
type SessionType =
  | 'practice'    // Phase 1 — gentle coins, no combo pressure
  | 'mission'     // Phase 1 — full economy + combo
  | 'quest'       // Phase 1 — full economy + combo
  | 'exam'        // Phase 1 — NO economy, NO combo, NO character HUD
  | 'game'        // Phase 2 — full game HUD
  | 'challenge'   // Phase 2 — compete HUD + live coin strip
  | 'arena';      // Phase 2 — same as challenge

// Server: economy engine checks sessionType before any award
if (sessionType === 'exam') return; // NEVER award coins in exam
```

**Client engines (`apps/mobile/engines/`):** Preview/display only. Server response is always authoritative for final coin/XP values.

---

## 7.1 Idempotency (Mandatory — All Submit Endpoints)

```
Header: Idempotency-Key: <uuid-v4>
```

Applies to: `/missions/submit`, `/practice/session/:id/submit`, `/tests/:id/submit`, `/quests/:id/submit`, `/game-sessions/:id/submit`, `/challenges/:id/submit`, `/my-world/place`

Server:
1. Check Redis `idempotency:{userId}:{key}` — if exists, return cached response
2. Process in DB transaction
3. Store response in Redis TTL 24h
4. `currency_ledger` UNIQUE on `(user_id, idempotency_key)`

See [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) §7 and [EDGE-CASES.md](./EDGE-CASES.md) §1–2.

---

## 8. Performance & API Optimization

### 8.1 Client Caching Strategy (TanStack Query)

| Data | Stale Time | Cache Time | Refetch |
|---|---|---|---|
| Home aggregate | 30s | 5min | on focus |
| Skill tree | 2min | 10min | after session submit |
| Question session | ∞ (manual) | session duration | never |
| World map | 5min | 30min | on level complete |
| Locker catalog | 10min | 1hr | on purchase |
| Friend list | 1min | 5min | on focus |
| Leaderboard | 5s | 30s | WebSocket primary |

### 8.2 Pagination (Mandatory)

```
All list endpoints:
  ?page=1&limit=20

Defaults:
  questions: 20
  ledger: 20
  friends: 50
  chat history: 30
  achievements: all (usually < 50)
```

### 8.3 Asset Loading

```typescript
// Lazy load world assets
const WorldBackground = lazy(() => import('@/assets/worlds/quant-city'));

// Preload during idle
InteractionManager.runAfterInteractions(() => {
  preloadAssets(['character-hair', 'next-level-bg']);
});

// Image format: WebP only in production
// Max dimensions: backgrounds 1080w, icons 128w, character layers 512w
```

### 8.4 WebSocket Scope (Phase 2 Only — Minimal)

```
USE WebSocket for:
  ✅ Arena lobby ready states
  ✅ Live coin strip during compete/arena
  ✅ World chat messages
  ✅ Visitor presence in world

DO NOT use WebSocket for:
  ❌ Question loading
  ❌ Home screen data
  ❌ Profile/stats
  ❌ Building placement sync (use REST + optimistic UI)
  ❌ Decorative object positions
```

---

## 9. Zero Payment Architecture

```typescript
// constants/featureFlags.ts
export const PAYMENTS_ENABLED = false; // NEVER set to true

// CI script: scripts/ci/check-no-payments.sh
// Fails build if these packages detected:
const BANNED_PACKAGES = [
  'react-native-iap',
  'react-native-purchases',
  '@stripe/stripe-react-native',
  'razorpay',
  'react-native-google-mobile-ads',
];
```

**Economy flow:**
```
Correct answer → server awards coins → client displays
Spend coins → server deducts → client updates
NO real money ever enters the system
```

---

## 10. Shared Packages

### `packages/shared-types/`

```typescript
// All entities typed once — used by mobile, api, admin
export interface Question { ... }
export interface User { ... }
export interface SessionType { ... }
export interface HomeAggregate { ... }
// etc.
```

### `packages/shared-schemas/`

```typescript
// Zod schemas — validation on client AND server
export const SubmitAnswerSchema = z.object({ ... });
export const CreateChallengeSchema = z.object({ ... });
```

**Rule:** If a type or schema exists in two places, it belongs in shared packages.

---

## 11. Testing Strategy

### 11.1 By Phase

| Phase | Tests |
|---|---|
| **Phase 1** | Unit: all engines. Integration: auth, practice, exam, mission, economy APIs |
| **Phase 2** | + Unit: game-mode engine. Integration: worlds, compete, my-world. E2E: Maestro flows |
| **Phase 3** | Full regression. Performance profiling. 5+ physical devices via Expo Preview APK |

### 11.2 Expo Testing Pipeline

```
Development:
  npx expo start → Expo Go (UI only, early Phase 1)
  eas build --profile development → Dev Client (auth, push, full native)

Pre-launch:
  eas build --profile preview → Preview APK → internal testers

Production:
  eas build --profile production → AAB
  eas submit → Google Play internal track → closed testing → production
```

### 11.3 Critical E2E Flows (Maestro)

```
Phase 1:
  1. Login → onboarding → character → home
  2. Daily mission complete → coins earned
  3. Practice session → bookmark
  4. Exam mode → submit → review (verify NO coin UI)
  5. Wrong answer → quest discovered

Phase 2:
  6. World map → speed run level
  7. Boss battle complete
  8. Locker equip cosmetic
  9. Compete → verify same questions → coin winner
  10. My world → place building

Phase 3:
  Full regression of all 10 + performance check
```

---

## 12. Feature Flags (Phase Gates)

```typescript
// apps/mobile/constants/featureFlags.ts

export const FEATURES = {
  // Phase 1 — always true after Phase 1 complete
  AUTH: true,
  PRACTICE: true,
  EXAM_MODE: true,
  DAILY_MISSION: true,
  ECONOMY: true,
  SKILL_TREE: true,
  QUESTS: true,

  // Phase 2 — false until Phase 2 starts
  WORLD_MAP: false,
  GAME_MODES: false,
  LOCKER: false,
  COMPETE: false,
  MY_WORLD: false,
  ARENA: false,
  SOCIAL: false,
  WEBSOCKET: false,

  // Never true
  PAYMENTS: false,
  ADS: false,
} as const;
```

Backend mirrors with environment-based module loading — Phase 2 modules not mounted until ready.

---

## 13. Deployment

### 13.1 EAS Configuration

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./play-store-key.json",
        "track": "internal"
      }
    }
  }
}
```

### 13.2 Release Process (Phase 3)

```
1. Phase 1 checklist ✅
2. Phase 2 checklist ✅
3. Phase 3 polish complete
4. Full Maestro regression pass
5. eas build --profile preview → test on 5+ devices
6. Bug fix sprint — zero P0/P1
7. eas build --profile production
8. eas submit → Google Play internal track
9. Closed testing (1 week minimum)
10. Promote to production
11. Monitor Crashlytics 72 hours
```

---

## 14. Environment Variables

### Mobile (`app.config.ts`)
```typescript
extra: {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  wsUrl: process.env.EXPO_PUBLIC_WS_URL,       // Phase 2
  firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  environment: 'development' | 'staging' | 'production',
  phase: '1' | '2' | '3',                      // feature gate reference
}
```

### API (`.env`)
```
DATABASE_URL=
REDIS_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
NODE_ENV=
# NO STRIPE, NO RAZORPAY, NO BILLING KEYS — EVER
```

---

## 15. CI/CD Pipeline

```yaml
# .github/workflows/ci.yml (simplified)
jobs:
  lint-and-typecheck:
    - eslint + prettier check
    - tsc --noEmit (mobile + api + shared)

  unit-tests:
    - jest engines/ (mobile)
    - jest engines/ + integration/ (api)

  no-payment-audit:
    - scripts/ci/check-no-payments.sh

  build-preview:          # Phase 2+ only, on main branch
    - eas build --profile preview --non-interactive
```

---

## 16. Related Specifications

| Doc | Covers |
|---|---|
| [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) | Coins, XP, combo, streak, mastery, idempotency |
| [QUEST-RULES.md](./QUEST-RULES.md) | Quest triggers, limits |
| [TOPIC-TAXONOMY.md](./TOPIC-TAXONOMY.md) | Topic slugs |
| [EDGE-CASES.md](./EDGE-CASES.md) | Failure modes |
| [ENVIRONMENT.md](./ENVIRONMENT.md) | Expo pipeline, env URLs |

---

*End of Architecture Document*
