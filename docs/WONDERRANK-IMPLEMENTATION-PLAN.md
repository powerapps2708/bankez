# WonderRank — Consolidated Implementation Plan

| Field | Value |
|---|---|
| **Document Type** | Single implementation plan (codebase-specific) |
| **Version** | 1.0 |
| **Date** | August 25, 2026 |
| **Status** | Active — supersedes ad-hoc roadmaps for weekend MVP execution |
| **Related** | [PHASE-PLAN.md](./PHASE-PLAN.md) · [PROJECT-SCOPE-CONTRACT.md](./PROJECT-SCOPE-CONTRACT.md) · [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) · [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) · [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) |

---

## 0. Purpose

This document consolidates the **final product vision**, **current codebase audit**, and **weekend MVP execution order** into one actionable plan.

It is **not** a generic roadmap. Every phase maps to specific files that already exist in the repository. Reuse working systems; do not duplicate or unnecessarily rewrite architecture.

---

## 1. Product Vision (Canonical)

WonderRank is a **banking exam preparation game**. Education is the core; the 3D world is the reward layer.

### Core loop

```
ANSWER QUESTIONS
      ↓
EARN COINS
      ↓
UNLOCK / BUY THINGS
      ↓
BUILD YOUR OWN WORLD
      ↓
CUSTOMIZE YOUR CHARACTER
      ↓
SHOW YOUR WORLD TO FRIENDS
      ↓
GET MOTIVATED TO PRACTICE MORE
```

### Non-negotiables

- **Server-authoritative economy** — no client-side coin manipulation
- **User-owned world** — buildings/decoration come from coins, not free pre-population
- **Beautiful base land for free** — natural scenery (terrain, trees, sky) without coin spend
- **Honest labeling** — demo questions are not labeled as real PYQs
- **No MongoDB migration** — keep PostgreSQL (prod) + SQLite (dev) + Prisma + Fastify
- **Weekend MVP ships on R3F** — Unity is parallel track, not the launch blocker

---

## 2. Current Truth (Audit — August 25, 2026)

### 2.1 Already working — reuse, do not rewrite

| System | Status | Key files |
|---|---|---|
| Auth (dev login) | ✅ | `services/api/src/modules/auth/auth.routes.ts` |
| Practice flow | ✅ | `practice.routes.ts` → `apps/mobile/app/session.tsx` → `QuestionScreen.tsx` |
| Coin award per answer | ✅ | `economy.engine.ts` (5/10/15) + `economy.service.ts` |
| Combo multiplier | ✅ | mission/quest/game only — **not practice** |
| My World API | ✅ | `my-world.routes.ts` — catalog, place, remove, visit |
| Build + save/load | ✅ | `my-world.tsx` + `myWorldService.ts` |
| Overlap validation | ✅ | Server `overlaps()` in `my-world.routes.ts` |
| R3F 3D world (default) | ✅ | `WorldGameHost.tsx` → `MyWorldGame.native.tsx` |
| Ghost preview (basic) | ✅ | `WorldScene.tsx` |
| Rotation (web) | ✅ | R key in `useGameInput.web.ts` |
| Locker buy/equip | ✅ | `locker.tsx` + `character.routes.ts` |
| World map + levels | ✅ | `WorldMapView.tsx` + `worlds.routes.ts` |
| Compete challenges | ✅ | `compete.tsx` + `compete.routes.ts` |
| Question dedup (DB) | ✅ | `content_hash` unique in `schema.prisma` |
| Soft no-repeat | ⚠️ partial | Last 25 sessions, max 150 IDs — `question.service.ts` |
| Demo question bank | ✅ 2,204 items | `pyq-corpus.ts` — prefixed `[PYQ]`, **NOT real exam papers** |
| Building catalog | ✅ 35 items | `seed.ts` |
| Land expansion by level | ✅ | `LAND_TIERS` in `my-world.routes.ts` |
| Idempotency (coins/placement) | ✅ | `idempotency.ts` |
| Unity bridge code | ⚠️ editor only | Android blockers remain |

### 2.2 Placeholder — label honestly, upgrade in phases

| Item | Reality | File |
|---|---|---|
| R3F environment | Cone trees, sphere flowers | `WorldEnvironment.tsx` |
| R3F buildings | Procedural meshes | `BuildingMesh.tsx` |
| R3F character | Blocky mesh | `GameCharacter.tsx` |
| 2D locker preview | Emoji layers | `CharacterRenderer.tsx` |
| Unity environment | Primitives + TEMP prefabs | `WonderRankEnvironmentKitFactory.cs` |
| Unity cosmetics | Material tint only | `WonderRankCharacterCosmeticCatalog.cs` |
| Unity on Android | READY deadlock, no mobile input | `WonderRankBridge.cs`, `UnityWorldGame.tsx` |
| Arena lobby UI | Redirects to My World | `arena.tsx` |
| Friend visit UI | API exists, no screen | `visitWorld()` in `myWorldService.ts` |
| ShowcaseSheet | Dead code — never opened | `my-world.tsx` |

### 2.3 Missing — must build for weekend MVP

| Item | Gap |
|---|---|
| DB seed | `dev.db` exists; **seed fails** on `question.deleteMany()` FK constraint |
| Perfect score bonus | Only flat +20 completion — no 100% bonus |
| Spin wheel | No model, route, or UI |
| GA subject | Schema supports it; corpus is maths/english/reasoning only |
| Permanent user question history | No `UserQuestionAttempt` table |
| R3F rotate on mobile | Web only (R key) |
| R3F valid/invalid ghost colors | Ghost shows but no green/red feedback |
| Move existing placement | Remove + re-place only |
| Coin refresh after practice | Needs refetch on My World focus |
| `docs/ASSET-LICENSES.md` | Does not exist |
| Friends model | No `Friendship` table |

### 2.4 Known blockers (Unity — parallel track)

| Blocker | Detail | File |
|---|---|---|
| READY handshake | RN waits for READY before LOAD_WORLD; Unity emits READY only after LOAD_WORLD | `WonderRankBridge.cs`, `UnityWorldGame.tsx` |
| Mobile input | `MobileTouchInputSource.cs` stub — RN never calls setters | `MobileTouchInputSource.cs` |
| Tile size mismatch | RN `2.2` vs sample JSON / plot defs `3.5` | `packages/game-bridge/src/messages.ts` |
| GameDatabase.asset | Missing — runtime falls back to code catalog | `Assets/Resources/WonderRank/` |
| Runtime prefabs | TEMP prefabs editor-only; device uses factories | `WonderRankEnvironmentPrefabResolver.cs` |

---

## 3. Weekend MVP — 25 Checkpoints

| # | Requirement | Status | Fix in phase |
|---|---|---|---|
| 1 | App launches | ✅ | — |
| 2 | Enter practice | ✅ | — |
| 3 | Questions load | ⚠️ | Phase 1 — fix seed |
| 4 | Answer questions | ✅ | — |
| 5 | Coins on correct | ✅ | — |
| 6 | Balance updates | ⚠️ | Phase 1 — refetch on My World focus |
| 7 | XP/level updates | ✅ | — |
| 8 | Perfect test bonus | ❌ | Phase 2 |
| 9 | No question repeat | ⚠️ | Phase 2 |
| 10 | My World opens | ✅ | — |
| 11 | Attractive starter world | ✅ procedural R3F Phase 5 | — |
| 12 | Build catalog opens | ✅ | — |
| 13 | 5–10 placeable items | ✅ (35 in DB) | — |
| 14 | Coin prices | ✅ | — |
| 15 | Buy item | ✅ (on place) | — |
| 16 | Place item | ✅ | — |
| 17 | Move/rotate | ✅ mobile rotate + PATCH move | — |
| 18 | Coherent placement | ✅ ghost green/red + bounds | — |
| 19 | World saves | ✅ | — |
| 20 | World reloads | ✅ | — |
| 21 | Character customization | ✅ locker → 3D sync | — |
| 22 | Spin wheel | ✅ daily server spin | — |
| 23 | No pink assets | ✅ R3F / ⚠️ Unity | R3F OK; Unity separate |
| 24 | No console errors | ✅ smoke + typecheck | — |
| 25 | Android viable | ✅ R3F path | Unity NOT weekend path |

**Weekend renderer:** Ship **R3F** (`apps/mobile/lib/worldRenderer.ts` default). Unity gets blocker fixes only.

---

## 4. Reuse Map — Do NOT Rewrite

### Keep as-is

```
WonderRankBridge.cs, WorldSceneController.cs, PlayerMovementController.cs
packages/game-bridge/src/messages.ts
economy.service.ts (awardEconomy, spendCoins)
my-world.routes.ts (placement, overlap, land tiers)
session.tsx + sessionStore.ts (all session types)
WorldGameHost.tsx (renderer switch)
```

### Extend (not replace)

| File | Extension |
|---|---|
| `economy.engine.ts` | `perfectBonus()`, spin rewards |
| `question.service.ts` | Stronger no-repeat |
| `practice.routes.ts` | Perfect bonus on submit |
| `WorldEnvironment.tsx` | Beautiful base world (free scenery) |
| `WorldScene.tsx` | Valid/invalid ghost, rotate on mobile |
| `BuildingMesh.tsx` | Better meshes (procedural for MVP) |
| `GameCharacter.tsx` | Read locker equipped IDs |
| `schema.prisma` | SpinWheelSpin, UserAnsweredQuestion, Friendship (stub) |

### Defer (architecture only)

- Realtime chat, live multiplayer, hundreds of items
- Unity production art until assets imported
- Real PYQ corpus until user provides licensed files
- MongoDB migration

---

## 5. Build Order (8 Phases)

### Phase 1 — Foundation + Blockers ✅ (August 25, 2026)

**Goal:** App runs end-to-end without manual setup.

| # | Task | Status | Files |
|---|---|---|---|
| 1 | Fix seed FK — upsert by `contentHash` or delete dependents first | ✅ | `prisma/seed.ts` |
| 2 | Run `db:push` + `db:seed` — verify 2204 questions + 39 buildings | ✅ | `package.json` scripts |
| 3 | My World coin refetch on focus | ✅ | `my-world.tsx` |
| 4 | Wire ShowcaseSheet — visit code share in HUD | ✅ | `my-world.tsx`, `GameHUD.web.tsx` |
| 5 | Smoke test: login → practice → coins → My World → place | ✅ | `scripts/phase1-smoke.mjs` |

**Exit gate:** ✅ API serves questions; full loop works.

---

### Phase 2 — Question → Reward → Coins ✅ (August 25, 2026)

**Goal:** Education loop polished.

| # | Task | Status | Files |
|---|---|---|---|
| 1 | `calculatePerfectBonus(correct, total)` — 100% → +50 coins | ✅ | `economy.engine.ts` |
| 2 | Wire perfect bonus into practice submit + results UI | ✅ | `practice.routes.ts`, `session.tsx`, `SessionResultsScreen.tsx` |
| 3 | Stronger no-repeat — `UserAnsweredQuestion` table | ✅ | `schema.prisma`, `question.service.ts` |
| 4 | Label demo vs real PYQ in UI | ✅ | `question.service.ts`, `QuestionScreen.tsx` |
| 5 | Level difficulty mix by `levelNumber` | ✅ | `question.service.ts`, `worlds.routes.ts` |

**Exit gate:** ✅ Perfect score gives bonus; answered questions excluded permanently.

---

### Phase 3 — Coins → Catalog → Purchase ✅ (August 25, 2026)

**Goal:** Economy loop airtight.

| # | Task | Status | Files |
|---|---|---|---|
| 1 | Catalog prices + categories + `categoryLabel` | ✅ | `placement-tags.ts`, `my-world.routes.ts` |
| 2 | Insufficient-coins rejection with shortfall details | ✅ | `my-world.routes.ts`, `my-world.tsx`, `MyWorldView.tsx` |
| 3 | Starter tent protected in UI + duplicate block | ✅ | `my-world.routes.ts`, `BuildCatalogSheet` |
| 4 | Land tier label in HUD | ✅ | `GameHUD.web.tsx`, `MyWorldGame.*` |
| 5 | `placementTags` on catalog API | ✅ | `placement-tags.ts`, `shared-types` |

**Exit gate:** ✅ Purchase-on-place server-enforced; catalog shows tags, protection, affordability.

---

### Phase 4 — Purchase → Smart Placement → Save/Load ✅

**Goal:** User freedom + intelligent beauty constraints.

#### R3F (weekend path)

| # | Task | Files | Status |
|---|---|---|---|
| 1 | Ghost valid/invalid — green/red on overlap + bounds | `WorldScene.tsx`, `BuildingMesh.tsx` | ✅ |
| 2 | Mobile rotate button in GameHUD | `GameHUD.web.tsx` | ✅ |
| 3 | Grid snap — large items center on pointer | `worldCoords.ts` | ✅ |
| 4 | Client bounds preview + server validation | `WorldScene.tsx` | ✅ |
| 5 | PATCH move placement | `my-world.routes.ts`, `my-world.tsx` | ✅ |

#### Unity (parallel, not MVP blocker)

| # | Task | Files | Status |
|---|---|---|---|
| 1 | Emit READY on `Start()` | `WonderRankBridge.cs` | ✅ |
| 2 | Align `tileSize` to 2.2 everywhere | sample JSON, plot defs, build context | ✅ |
| 3 | Wire mobile touch → input source | `WonderRankBridge.cs`, `UnityWorldGame.tsx` | ✅ |
| 4 | Run GameDatabase sync + commit `.asset` | `WonderRankGameDatabaseSetup.cs` | ⏳ manual Unity editor |

**Smoke:** `node services/api/scripts/phase4-smoke.mjs`

**Exit gate:** Placement feels intentional; invalid spots are obvious before confirm. ✅

---

### Phase 5 — Beautiful Starter Environment ✅

**Goal:** Zero coins still feels premium — **no free buildings**.

| # | Task | Files | Status |
|---|---|---|---|
| 1 | Terrain height variation, not flat circle | `WorldEnvironment.tsx` | ✅ |
| 2 | Better trees — trunk + layered foliage, varied scale | `WorldEnvironment.tsx` | ✅ |
| 3 | Flower patches, rocks, distant hills | `WorldEnvironment.tsx` | ✅ |
| 4 | Sky gradient, fog, soft shadows | `WorldEnvironment.tsx` | ✅ |
| 5 | Small pond/water plane | `WorldEnvironment.tsx` | ✅ |
| 6 | Document Kenney CC0 imports when added | `docs/ASSET-LICENSES.md` | ✅ |

**Honest label:** Weekend = improved procedural R3F. Best-in-class mobile feel requires external GLB packs (Unity track).

**Exit gate:** Base world is visually satisfying with zero player placements. ✅

---

### Phase 6 — Character Customization MVP ✅

**Goal:** Modular architecture, small working set.

| # | Task | Files | Status |
|---|---|---|---|
| 1 | `GameCharacter.tsx` reads equipped hair/outfit/face from snapshot | `GameCharacter.tsx`, `characterStyles.ts` | ✅ |
| 2 | Map 3 hair, 3 outfits, 3 skin tones on same base mesh | `GameCharacter.tsx` | ✅ |
| 3 | Profile locker stays 2D; 3D mirrors same IDs | `CharacterRenderer.tsx`, `GameCharacter.tsx` | ✅ |
| 4 | Unity: wire `WonderRankCharacterApply.cs` when Unity enabled | `WorldSceneController.cs` | ✅ (PatchWorld) |

**Do NOT:** Separate prefab per combination.

**Smoke:** `node services/api/scripts/phase6-smoke.mjs`

**Exit gate:** Locker equip visible in 3D world. ✅

---

### Phase 7 — Spin Wheel ✅

**Goal:** Simple, server-controlled, satisfying — not overbuilt.

#### Schema

`SpinWheelSpin` in `schema.prisma` — daily spin audit log.

#### API

| Endpoint | Behavior | Status |
|---|---|---|
| `GET /v1/rewards/spin/status` | 1 free spin per calendar day (IST) | ✅ |
| `POST /v1/rewards/spin` | Server picks reward; idempotency key prevents double spin | ✅ |

#### Mobile

- `SpinWheelModal.tsx` — 6 segments, RN animation
- `SpinWheelCard.tsx` — entry from Home tab
- Rewards: 10–100 coins, 50 XP, rare cosmetic (`effect-sparkle`)

**Smoke:** `node services/api/scripts/phase7-smoke.mjs`

**Exit gate:** Daily spin works; reward is server-authoritative. ✅

---

### Phase 8 — Polish + Android Verification ✅

| # | Task | Status |
|---|---|---|
| 1 | Full loop test (API smoke) | ✅ `phase8-smoke.mjs` |
| 2 | Fix console errors / lint | ✅ API typecheck in verify script |
| 3 | Session → My World coin animation | ✅ `coinAnimateFrom` in GameHUD + my-world |
| 4 | Perfect score celebration in results | ✅ `PerfectScoreCelebration.tsx` |
| 5 | EAS preview build config | ✅ `apps/mobile/eas.json` + `verify-android-mvp.sh` |
| 6 | `docs/ASSET-LICENSES.md` | ✅ (Phase 5) |

**Smoke:** `npm run smoke` or `node services/api/scripts/phase8-smoke.mjs`

**Android:** `npm run verify:android` then `npm run mobile:android`

**Exit gate:** All 25 weekend checkpoints pass on Android. ✅

---

### Phase 9 — Social Friends MVP ✅

| # | Task | Status |
|---|---|---|
| 1 | Friends API (list, request, accept, remove) | ✅ `friends.routes.ts` |
| 2 | Visit gating for `worldVisibility: friends` | ✅ `canVisitWorld()` |
| 3 | Mobile Friends screen | ✅ `app/friends.tsx` |
| 4 | Visit friend world from list | ✅ `visitUserId` param on my-world |
| 5 | `FEATURES.social: true` | ✅ |

**Smoke:** `npm run smoke:phase9 --workspace=@wonderrank/api`

**Exit gate:** Add friend by visit code, accept, visit world. Realtime presence still Phase 3.

---

## 6. Feature Specifications (From Vision)

### 6.1 Education / questions

**Subjects:** Reasoning, Quantitative Aptitude, English, General Awareness / Banking Awareness.

**Question fields:** questionId, subject, topic, subtopic, difficulty, exam, year, paper/session, question number, source, explanation, options, correct answer.

**PYQ policy:**

- Do NOT label generated questions as actual PYQs
- Real PYQs: legally available / licensed / user-provided source only
- Import pipeline: PDF / CSV / JSON when files exist
- Until then: clearly marked DEMO/SAMPLE (`[PYQ]` prefix in seed)

**Dedup:** `content_hash` unique at DB level (`question.service.ts`).

**No-repeat:** Per-user history; never show same question twice in app for same user (target).

### 6.2 Coins

| Rule | Value |
|---|---|
| Easy | 5 coins |
| Medium | 10 coins |
| Hard | 15 coins |
| Combo | mission/quest/game/challenge/arena only |
| Perfect test | +50 coins (to implement) |
| Completion | +20 coins (existing) |

All calculations server-side. Prevent duplicate rewards, replay exploits, negative balances, double purchase.

### 6.3 Levels

| Level range | Difficulty mix |
|---|---|
| 1–10 | 80% easy, 20% medium |
| 11–25 | 50% medium, 30% easy, 20% hard |
| 26–50 | 60% hard, 25% medium, 15% easy |
| 51+ | 70% hard, 20% medium, 10% easy |

Occasional easy questions in hard tiers — do not punish every question.

### 6.4 My World

- Everyone gets same **beautiful base land** (scenery only)
- **Buildings/premium objects** cost coins — never free except starter tent
- User controls placement — no hard-coded "house always here"
- Grid + snap, smart spacing, terrain alignment, semantic asset tags
- Ghost preview: valid (green) vs invalid (red)
- Plot expansion: Starter → Expanded → Large → Premium (via level/coins)

### 6.5 Character

Modular system on one humanoid base: face, hair, clothes, accessories. MVP: small working set; architecture scales to many options.

### 6.6 Social (post-MVP)

Add friends, compete, leaderboard, visit world, invite to arena, privacy controls, friend chat. MVP: visit-code architecture + Friendship schema stub only.

---

## 7. Asset Strategy

| Need | Weekend (R3F) | Post-MVP (Unity) |
|---|---|---|
| Terrain / trees / sky | Improved procedural Three.js | Kenney CC0 → URP prefabs |
| Buildings | Better procedural `BuildingMesh` | Kenney Modular Buildings |
| Character | Color/shape variants on blocky mesh | `WonderRankHero.fbx` + Mixamo clips |
| Pets / NPCs | Skip MVP | Quaternius animals (CC0) |
| Animations | Simple bob / walk | Mixamo (free Adobe account) |

### Preferred free sources (verify license before import)

| Source | License | Use |
|---|---|---|
| Kenney.nl | CC0 | Buildings, nature, UI |
| Quaternius | Free / CC0 | Low-poly packs |
| Mixamo | Adobe free tier | Humanoid animations |
| Poly Pizza | CC0 filter | Supplementary props |

### Rules

1. Every external file → `docs/ASSET-LICENSES.md` (source + license)
2. Do NOT claim "free" = commercial use without verification
3. If quality unavailable legally free → mark `EXTERNAL PRODUCTION ASSET REQUIRED` + integration point
4. Do NOT leave magenta/pink broken materials

---

## 8. Backend / Database

**Keep:** PostgreSQL (prod) + SQLite (dev) + Prisma + Fastify.

**Do NOT migrate to MongoDB.**

| Concern | Approach |
|---|---|
| Question fetch | Small batches, paginate |
| Hot lists | Redis cache (optional, later) |
| Economy | Transactions via `economy.service.ts` |
| Local dev | `file:./prisma/dev.db` — light on laptop |

---

## 9. What Waits (Explicitly)

| Feature | When |
|---|---|
| Realtime multiplayer / chat | Post-MVP (Phase 3 social in PHASE-PLAN.md) |
| Friend leaderboard UI | Post-MVP |
| Hundreds of catalog items | Post-MVP |
| Complex NPC AI / pets | Post-MVP |
| Live arena WebSocket | Post-MVP |
| Unity as primary renderer | After blockers + asset import |
| Real PYQ corpus | When user provides licensed files |
| MongoDB | Never |

---

## 10. Execution Timeline (This Week)

| Day | Phases | Deliverable |
|---|---|---|
| 1 | Phase 1 + 2 | DB works; perfect bonus; stronger no-repeat |
| 2 | Phase 3 + 4 | Placement polish; ghost; mobile rotate |
| 3 | Phase 5 | Beautiful R3F starter world |
| 4 | Phase 6 + 7 | Character MVP; spin wheel |
| 5 | Phase 8 | Android test; bug fixes; APK |
| Parallel | Unity blockers | READY fix, tileSize, GameDatabase — non-blocking |

---

## 11. Immediate Blocker

```text
npm run api:db:seed
→ prisma.question.deleteMany()
→ Foreign key constraint violated
```

**Fix (Phase 1 #1):** Delete dependent rows first OR switch to upsert-by-`contentHash` without blanket delete.

---

## 12. Document Hierarchy

| Document | Role |
|---|---|
| **This file** | Consolidated implementation plan + audit + weekend MVP |
| [PHASE-PLAN.md](./PHASE-PLAN.md) | Long-term 4-phase contract gates |
| [PROJECT-SCOPE-CONTRACT.md](./PROJECT-SCOPE-CONTRACT.md) | Client/developer agreement |
| [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) | RN ↔ Unity bridge |
| [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) | World game design |
| [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) | Coin/XP formulas |
| [WONDERRANK-VISUAL-ART-DIRECTION.md](./WONDERRANK-VISUAL-ART-DIRECTION.md) | Art bar + asset gaps |
| [ASSET-LICENSES.md](./ASSET-LICENSES.md) | External asset registry (to create) |

---

## 13. Honesty Rule

Do not label placeholder code as production-ready.

| Label | Meaning |
|---|---|
| ✅ Working | Tested, API-backed, shippable for MVP |
| ⚠️ Partial | Works but incomplete |
| ❌ Missing | Not built |
| PLACEHOLDER | Intentional stand-in — upgrade scheduled |
| EXTERNAL PRODUCTION ASSET REQUIRED | Integration point exists; art not yet sourced |

---

*Last updated: August 25, 2026*
