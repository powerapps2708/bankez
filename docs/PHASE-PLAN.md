# WonderRank — 3-Phase Development Plan
## Master Execution Roadmap (Zero Loose Ends)

| Field | Value |
|---|---|
| **Version** | 4.0 |
| **Last Updated** | August 24, 2026 |
| **Status** | Canonical Build Order — All docs must align to this |
| **Weekend MVP Plan** | [WONDERRANK-IMPLEMENTATION-PLAN.md](./WONDERRANK-IMPLEMENTATION-PLAN.md) |
| **Gaming Strategy** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) |
| **Testing** | Expo Dev Client + Expo Go (early) → EAS Preview APK |
| **Deployment** | EAS Build → Google Play Store (production) |
| **Payments** | **NONE — App is 100% free. No IAP, no ads, no subscriptions.** |

---

## 0. How to Read This Document

This is the **single source of truth for build order**.

| Phase | Goal | Rule |
|---|---|---|
| **Phase 1** | Educational app + foundational game systems | Ship complete learning engine + economy + world APIs + R3F prototype |
| **Phase 2** | Real 3D world + character + arenas (**Unity**) | Unity MY WORLD MVP; no fake 3D UI as final |
| **Phase 3** | Multiplayer + social worlds | Realtime visit, invite, chat, live arena — no fake multiplayer UI |
| **Phase 4** | Advanced world building + scale + launch | Content scale, polish, performance, Play Store |

**If a feature is not listed in its phase, it does not ship until that phase gate passes.**

### 0.1 Gaming Architecture Note (Aug 2026)

- **React Native** owns education, exam mode, economy UI, navigation.
- **Unity** owns 3D gameplay (MY WORLD, character, arenas) — see GAMING-ARCHITECTURE.md.
- Existing **R3F prototype** (`apps/mobile/components/world3d/`) is Phase 1 validation only — freeze major R3F investment after Phase 1.
- Do **not** claim AAA graphics until Unity assets ship.

---

## 1. Global Constraints (All Phases)

### 1.1 Zero Payment Policy
```
❌ No in-app purchases
❌ No subscriptions
❌ No ads
❌ No real-money coin packs
❌ No payment SDK (Razorpay, Stripe, Google Billing) — DO NOT INSTALL
❌ No "premium" tier
✅ Coins earned ONLY through learning
✅ All content free for all users
```

### 1.2 Performance Policy (No API Overload)
```
✅ Paginate all lists (default limit: 20)
✅ Cache aggressively on client (TanStack Query + MMKV)
✅ Batch related API calls (home screen = 1 aggregated endpoint)
✅ Lazy load assets (world art, character layers)
✅ Prefetch only what user is about to see
✅ WebSocket ONLY for: arena lobby, live compete coin strip, world chat
✅ No polling — use WebSocket or pull-on-focus
✅ Question text cached locally during active session
✅ Images: WebP, max 200KB per asset, 2x/3x only where visible
✅ API response target: < 300ms p95
```

### 1.3 Code Organization Policy
```
✅ Strict folder structure (see ARCHITECTURE.md §3)
✅ One responsibility per file
✅ Shared types in /types — never duplicate
✅ All API calls through /services — never inline fetch in components
✅ All business logic in /engines — never in UI components
✅ All Zod schemas in /schemas — shared client + server validation
✅ Feature flags per phase in /constants/featureFlags.ts
✅ Database: one migration per logical unit, never broken states
```

### 1.4 Testing Policy
```
Phase 1: Unit tests for engines + API integration tests
Phase 2: Component tests + E2E for game flows (Maestro)
Phase 3: Full regression on Expo Preview APK → Play Store internal track
Every phase: Manual QA checklist must pass 100% before next phase starts
```

---

## 2. Phase 1 — Foundation + Core Learning
**Duration:** Weeks 1–7  
**Theme:** *"The prep engine works flawlessly."*

### 2.1 Phase 1 Goal
User can sign up, create character, complete Daily Mission, practice all subjects, take full mock exams in Exam Mode, earn coins/XP, see skill mastery, get weakness quests — **with zero broken flows**.

### 2.2 Phase 1 — Backend (Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 1.1 | **Project scaffold** | Monorepo setup, ESLint, Prettier, TS strict, env config | Repo runs locally |
| 1.2 | **Database** | Migration 001: ALL tables (Phase 1 + Phase 2); Migration 002+: seeds/indexes only | `prisma migrate` clean |
| 1.3 | **Redis setup** | Cache, rate limits (100 req/min/user), idempotency key store | Redis connected |
| 1.4 | **Seed data** | Reward rules, skill nodes (TOPIC-TAXONOMY), starter cosmetics | Admin can see seeds |
| 1.5 | **Auth module** | Firebase OTP + Google + JWT issue/refresh | Login works on device |
| 1.6 | **Questions module** | CRUD, filters, pagination, import CSV/JSON | 100 test Qs imported |
| 1.7 | **Admin CMS v1** | Question CRUD, import, daily mission, **mock + sectional test builder** | Admin usable |
| 1.8 | **Practice module** | Start session, submit, instant feedback | All 3 subjects work |
| 1.9 | **Exam module** | Mock test start/submit/review, negative marking | Exam Mode isolated |
| 1.10 | **Mission module** | Daily mission fetch/submit, streak logic (IST — see ECONOMY-SPEC) | Daily mission works |
| 1.11 | **Economy engine** | Coins, XP, combo, ledger, idempotency, reward rules | Economy server-authoritative |
| 1.12 | **Skills module** | Skill tree fetch, mastery update (ECONOMY-SPEC formula) | Mastery updates on submit |
| 1.13 | **Quest engine v1** | Weakness quest auto-generation (QUEST-RULES triggers) | Wrong answers → quest |
| 1.14 | **User/Profile v1** | Profile fetch, bookmarks, basic stats | Profile loads |
| 1.15 | **Home aggregate API** | `GET /home` — dailyMission + activeQuest (see ECONOMY-SPEC §8) | 1 API call for Home |

### 2.3 Phase 1 — Mobile (Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 1.1 | **Project scaffold** | Expo Router, folder structure, theme tokens, feature flags | App boots |
| 1.2 | **Design tokens** | Colors, typography, spacing (Gen Z base — refined in P3) | Theme applied |
| 1.3 | **Auth screens** | Splash, login, OTP, onboarding (exam + subjects + character create) | Full auth flow |
| 1.4 | **Character renderer v1** | Layer system: face, hair, outfit (starter set) | Character visible |
| 1.5 | **Question screen v1** | Mode-aware: practice, mission, exam variants | 3 modes work |
| 1.6 | **Practice tab** | Subject tabs, filters, topic list, session flow | Full practice |
| 1.7 | **Tests tab** | Mock list, exam instructions, exam mode, results, review | Full exam flow |
| 1.8 | **Daily Mission** | Quest card, mission flow, completion overlay | Mission + streak |
| 1.9 | **Economy UI** | Coin counter, XP bar, combo indicator | Rewards visible |
| 1.10 | **Skill tree v1** | Visual tree, node tap, mastery display | Tree renders |
| 1.11 | **Quest UI** | Quest discovered modal, active quest card, completion | Quest flow works |
| 1.12 | **Home v1** | Player bar, daily mission, activeQuest, skill prompt — **no empty Phase 2 sections** | Home loads (1 API) |
| 1.13 | **Profile v1** | Player card basic, bookmarks, settings | Profile works |
| 1.14 | **Offline queue** | MMKV cache, submit retry queue | Offline graceful |

### 2.4 Phase 1 — Database Tables Required

```
✅ users, characters, cosmetics, user_inventory
✅ questions, bookmarks
✅ reward_rules, currency_ledger, user_levels
✅ skill_nodes, skill_mastery
✅ quest_templates, user_quests
✅ daily_missions, daily_mission_questions
✅ mock_tests, test_attempts
✅ game_sessions (log all attempts)
✅ admin_users
```

### 2.5 Phase 1 — Explicitly NOT Built Yet
```
⏸ World map gameplay
⏸ Game modes (Speed, Survival, Boss, Treasure)
⏸ My Locker (character frozen after onboarding — view only)
⏸ My World build system
⏸ Friend system / compete / arena
⏸ WebSocket
⏸ Push notifications (stub only — in-app stub, no FCM)
⏸ Advanced animations / Lottie polish
⏸ Compete + Games tab content (tabs show locked teaser only)
```

### 2.6 Phase 1 Acceptance Checklist (100% Required)

- [ ] Sign up → onboarding → character create → Home (no crash)
- [ ] Daily Mission: start → answer 10 Q → coins/XP/streak → review
- [ ] Practice: all 3 subjects, all filters, explanations, bookmarks
- [ ] Exam Mode: mock test, timer, negative marking, NO game UI visible
- [ ] Exam results → review answers → mastery updates
- [ ] Wrong answer on Probability → "PROBABILITY VAULT" quest appears
- [ ] Skill tree shows real mastery % from attempts
- [ ] Coins increase on correct; never decrease on wrong
- [ ] Combo multiplier visible and correct
- [ ] Admin: import 200+ questions, schedule daily mission, compose 3 mock + 5 sectional tests
- [ ] Home loads in **1 API call** (< 300ms); dailyMission + activeQuest fields correct
- [ ] Character created in onboarding; **cannot edit until Phase 2**
- [ ] Compete/Games tabs show locked teaser (no crash)
- [ ] Idempotency: double-submit does not double coins
- [ ] Streak follows IST rules (ECONOMY-SPEC §5)
- [ ] Weakness quest follows QUEST-RULES triggers exactly
- [ ] Offline: cached mission/submit queues on reconnect
- [ ] Zero payment code anywhere in codebase
- [ ] All Phase 1 unit + integration tests pass
- [ ] Expo dev build runs on physical Android device

**Phase 1 is NOT complete until every checkbox is checked.**

---

## 3. Phase 2 — Real 3D World + Character + Arenas (Unity)
**Duration:** Weeks 8–14  
**Theme:** *"A real game world — not quiz cards with game skin."*

### 3.1 Phase 2 Goal

Unity-embedded MY WORLD with rigged 3D character, smooth movement, build mode, and arena template — all wired to existing My World / locker / game-mode APIs.

### 3.2 Phase 2 — Unity & Bridge (Build Order)

| Step | Deliverable | Done When |
|---|---|---|
| 2.U1 | Unity project scaffold in monorepo | Project opens, Android build succeeds |
| 2.U2 | RN ↔ Unity bridge spike (Expo Dev Client) | Launch Unity from `my-world` screen |
| 2.U3 | Load `GET /my-world` JSON in Unity scene | Placements render from API |
| 2.U4 | Character rig MVP (idle/walk/run/jump) | Movement feels smooth on device |
| 2.U5 | Third-person camera rig | Camera follow polished |
| 2.U6 | Build mode UX in Unity + `POST /my-world/place` | Coins spent server-side; layout persists |
| 2.U7 | Locker cosmetic slots → Unity Addressables | Equipped items visible on character |
| 2.U8 | Arena scene template + REST lobby wiring | Enter arena from world |
| 2.U9 | Game mode overlay (boss HP, survival shields) | Session flows from existing API |
| 2.U10 | Feature flag: Unity vs R3F fallback | Safe rollback during rollout |

### 3.3 Phase 2 — App Layer (React Native — Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 2.1 | **World map screen** | Cinematic scrollable map, glowing nodes | Map navigable |
| 2.2 | **Game mode screens** | Speed Run, Survival, Boss, Treasure | All 4 playable (RN session UI) |
| 2.3 | **Boss UI** | HP bar, hit effects, victory screen | Boss complete flow |
| 2.4 | **My Locker** | Browse, equip, coin purchase | Locker complete |
| 2.5 | **Home v2 (Adventure Hub)** | Quick play, journey, next unlock | Hub complete |
| 2.6 | **Compete tab** | Create, lobby, podium (async REST) | Compete complete |
| 2.7 | **Unity entry screen** | Replace R3F as primary MY WORLD | 3D explore on APK |

### 3.4 Phase 2 — Backend (Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 2.B1 | **Worlds / levels** | 20+ data-driven levels | Map content live |
| 2.B2 | **Game modes engine** | Config-driven modes | All mode configs in DB |
| 2.B3 | **Cosmetic catalog v2** | 3D `assetKey` per item | Unity can resolve assets |
| 2.B4 | **Arena module** | Lobby REST lifecycle | Arena API complete |
| 2.B5 | **Admin CMS v2** | Worlds, bosses, cosmetics, buildings | Full admin |

### 3.5 Phase 2 — Explicitly NOT Built Yet (Phase 3)

```
⏸ Realtime multiplayer presence & positional sync
⏸ World visit with other players visible
⏸ World chat + private chat
⏸ WebSocket gateway
⏸ Spectator mode
```

### 3.6 Phase 2 Acceptance Checklist

- [ ] Unity MY WORLD loads from API on physical device
- [ ] Character walk/run/jump smooth (not robotic)
- [ ] Build placement persists via server
- [ ] Locker cosmetics visible on 3D character
- [ ] Arena template enterable; game session completes
- [ ] World map + 4 game modes end-to-end
- [ ] Compete async flow works; server-authoritative questions
- [ ] R3F deprecated behind flag or removed from primary path
- [ ] No mock/hardcoded game screens in production paths

---

## 4. Phase 3 — Multiplayer + Social Worlds
**Duration:** Weeks 15–20  
**Theme:** *"Friends can actually visit, roam, and play together."*

### 4.1 Phase 3 Goal

Realtime social layer: visit friends' worlds, invites, world/arena chat, live multiplayer arenas — with moderation (block, report, mute).

### 4.2 Phase 3 — Build Order

| Step | Deliverable | Done When |
|---|---|---|
| 3.1 | WebSocket gateway | Presence + chat transport |
| 3.2 | World visit (multiplayer) | 2+ players visible in same world |
| 3.3 | Invite system | World + arena invites push to friends |
| 3.4 | World privacy | Public / friends / invite / locked |
| 3.5 | World chat | Session chat with rate limits |
| 3.6 | Private friend chat | DM with report flow |
| 3.7 | Live arena sync | 2–4 players; fair scoring |
| 3.8 | Block / report / mute | Safety flows complete |
| 3.9 | Push notifications | Invite + challenge alerts |

### 4.3 Phase 3 Acceptance Checklist

- [ ] Friend can enter and roam another player's Unity world
- [ ] Arena locked state enforced server-side
- [ ] Live coin strip / leaderboard in arena (WebSocket)
- [ ] Chat moderation + report queue
- [ ] Reconnection does not duplicate rewards
- [ ] All Phase 1–2 regression still passes

---

## 5. Phase 4 — Advanced World Building + Scale + Launch
**Duration:** Weeks 21–26  
**Theme:** *"Scale content. Polish. Ship."*

### 5.1 Phase 4 Rule

```
✅ ALLOWED: Land tier expansion, treasure chains, events, visual polish,
            performance tuning, bug fixes, Play Store submission

❌ FORBIDDEN: New core architecture pivots, payment systems
```

### 5.2 Phase 4 — Content & World Scale

| Task | Detail |
|---|---|
| **100+ levels** | Data-driven; no per-level hardcoding |
| **Land progression** | Starter plot → city tiers |
| **Treasure chains** | Multi-step, legendary vaults |
| **Achievement landmarks** | Learning → world unlock table live |
| **Personal arena customization** | Layout, theme, decorations |

### 5.3 Phase 4 — Visual & Performance Polish

| Task | Target |
|---|---|
| Unity performance | 60fps mid-range; LOD + Addressables |
| Gen Z aesthetic pass | App layer + in-game HUD |
| Exam Mode audit | Zero game bleed |
| App size / memory | Profiled on 5+ devices |
| Security audit | No coin exploits; server-authoritative matches |

### 5.4 Phase 4 — Launch Checklist

- [ ] Full regression Phase 1–3 ✅
- [ ] Crash-free ≥ 99.5% closed testing
- [ ] Play Store listing live
- [ ] Deployment runbook delivered

---

## 6. Feature → Phase Map (Quick Reference)

| Feature | Phase |
|---|---|
| Auth + onboarding + character create | **1** |
| Practice (all subjects) | **1** |
| Exam Mode (mocks + sectional) | **1** |
| Daily Mission + streak | **1** |
| Coins + XP + combo | **1** |
| Skill tree + mastery | **1** |
| Weakness → quest | **1** |
| My World API + R3F prototype | **1** |
| World map + game mode sessions | **2** |
| Unity MY WORLD + 3D character | **2** |
| My Locker (full) + 3D preview | **2** |
| Arena template + REST lobby | **2** |
| Compete (async) | **2** |
| World visit (multiplayer) | **3** |
| World + arena chat | **3** |
| Live arena multiplayer | **3** |
| Friends + invites + privacy | **3** |
| 100+ levels + land tiers | **4** |
| Treasure chains + events | **4** |
| Gen Z polish + Play Store | **4** |

---

## 7. Timeline Summary

```
PHASE 1 ───────────────────── Weeks 1–7
  Education + foundational game systems
  Exit: Learning engine + economy + world APIs ✅

PHASE 2 ───────────────────── Weeks 8–14
  Unity 3D world + character + arenas
  Exit: Real explorable MY WORLD on device ✅

PHASE 3 ───────────────────── Weeks 15–20
  Multiplayer + social worlds
  Exit: Visit, chat, live arena ✅

PHASE 4 ───────────────────── Weeks 21–26
  Scale + polish + Play Store
  Exit: Launch ✅
```

---

## 8. Legacy Phase 2/3 Detail (Reference)

> The sections below retain granular checklists from v3.0. Map them to Phases 2–4 above.

## 3-LEGACY. Phase 2 — Game World + Identity + Social (v3.0 granular)
**Duration:** Weeks 8–14  
**Theme:** *"The game world is alive and social."*

### 3.1 Phase 2 Goal
Full game loop: world map, all game modes, character customization, fair compete, My World with friends visiting and arena — **every feature wired to real backend, no mock screens**.

### 3.2 Phase 2 — Backend (Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 2.1 | **Worlds module** | Worlds, levels, bosses, treasures CRUD + seed | 8 worlds, 20+ levels |
| 2.2 | **Game mode engine** | Config-driven Speed/Survival/Boss/Treasure | All 4 modes work |
| 2.3 | **Character module** | Full cosmetic catalog, locker, equip, coin purchase | Locker works |
| 2.4 | **Achievements** | Achievement criteria + cosmetic unlock triggers | Achievements fire |
| 2.5 | **Quest engine v2** | Analytics quests, treasure quests, daily variety | All quest types |
| 2.6 | **Compete module** | Challenge create/join, server question set, coin winner | Fair compete works |
| 2.7 | **Friends module** | Add, accept, block, report | Friend list works |
| 2.8 | **My World module** | Building catalog, place/move, coin deduct, expansion | Build works |
| 2.9 | **Social module** | World visibility, invites, visit sessions | Visit works |
| 2.10 | **WebSocket gateway** | World chat, presence, arena lobby, live coin strip | Real-time works |
| 2.11 | **Arena module** | Arena config, lobby, start, fair game launch | Arena works |
| 2.12 | **Notifications** | FCM push for quest, challenge, world invite | Push works |
| 2.13 | **Admin CMS v2** | Worlds, levels, bosses, cosmetics, buildings, quests | Full admin |

### 3.3 Phase 2 — Mobile (Build Order)

| Step | Module | Deliverable | Done When |
|---|---|---|---|
| 2.1 | **World map screen** | Cinematic scrollable map, glowing nodes, boss/treasure | Map navigable |
| 2.2 | **Game mode screens** | Speed Run, Survival, Boss Battle, Treasure Hunt | All 4 playable |
| 2.3 | **Boss UI** | HP bar, hit effects, victory screen | Boss complete flow |
| 2.4 | **Treasure UI** | Key found, path choice, vault reveal | Treasure flow works |
| 2.5 | **Character renderer v2** | Full layers: armor, accessories, effects, frames | Full character |
| 2.6 | **My Locker** | Browse, equip, coin purchase, rarity display | Locker complete |
| 2.7 | **Home v2 (Adventure Hub)** | Full layout: quick play, journey, friends, next unlock | Hub complete |
| 2.8 | **Profile v2 (Player Card)** | Skills, achievements, collection, records | Full player card |
| 2.9 | **Compete tab** | Create, lobby, live coin strip, podium | Compete complete |
| 2.10 | **My World screen** | Build mode, place buildings, showcase | Own world works |
| 2.11 | **World visit** | Enter friend's world, roam, tap objects | Visit works |
| 2.12 | **World chat** | Session chat overlay, emoji, reactions | Chat works |
| 2.13 | **Arena** | Lobby, ready states, game launch, results | Arena works |
| 2.14 | **Private chat** | Friend messaging | DM works |
| 2.15 | **Notifications** | In-app + push handling | Notifications work |

### 3.4 Phase 2 — Database Tables Added

```
✅ worlds, levels, bosses, treasure_challenges, user_level_progress
✅ game_modes
✅ achievements, user_achievements
✅ building_catalog, world_layouts, world_expansion
✅ challenges, challenge_participants
✅ friendships
✅ world_invites, world_sessions, world_messages
✅ arenas, arena_sessions, arena_participants
```

### 3.5 Phase 2 — Explicitly NOT Built Yet (Phase 3 Only)
```
⏸ Final Gen Z visual polish pass (layout locked — polish assets/animation only)
⏸ Advanced Lottie / particle effects
⏸ Sound design final pass
⏸ Play Store screenshot polish
⏸ Performance profiling optimization
```

**Moved to Post-Launch (not Phase 2 or 3):**
```
⏸ Spectator mode
⏸ Scheduled world events
⏸ Secret paths
⏸ Rematch / async challenges (unless time permits in Phase 2 week 14 buffer)
```

### 3.6 Phase 2 Acceptance Checklist (100% Required)

- [ ] World map: 20+ levels playable across worlds
- [ ] Speed Run, Survival, Boss Battle, Treasure Hunt all complete end-to-end
- [ ] Boss victory awards coins + XP + possible gear unlock
- [ ] My Locker: equip cosmetics, buy with coins, achievement unlocks work
- [ ] Home adventure hub: all 6 sections functional
- [ ] Compete: same questions verified (server log), coin winner correct
- [ ] Podium + share result card works
- [ ] My World: place building, coins deducted, layout persists
- [ ] Visit friend's world: roam, see buildings, tap trophies
- [ ] World chat: messages appear for all visitors in session
- [ ] Arena: 2–4 players, fair game, results, return to world
- [ ] Block/report/mute all work
- [ ] Push notification received for challenge invite
- [ ] Admin: create new level, assign questions, set rewards — appears in app
- [ ] No mock/hardcoded screens remain
- [ ] WebSocket reconnects gracefully
- [ ] All Phase 2 E2E tests pass on Expo Preview APK

**Phase 2 is NOT complete until every checkbox is checked.**

---

## 4-LEGACY. Phase 3 — Polish + Performance + Launch (v3.0 — now Phase 4)
**Duration:** Weeks 15–18  
**Theme:** *"Make it feel premium. Break nothing."*

### 4.1 Phase 3 Rule
```
✅ ALLOWED: Visual polish, animation refinement, performance tuning,
            bug fixes, accessibility, copy polish, asset optimization,
            test coverage increase, Play Store submission

❌ FORBIDDEN: New features, new screens, new API endpoints,
              new database tables, scope expansion
```

### 4.2 Phase 3 — Visual Polish (Gen Z Gaming UI)

| Task | Detail |
|---|---|
| **Gen Z aesthetic pass** | Dark cinematic backgrounds, neon blue/purple/cyan accents, bold type |
| **Not childish** | No cartoon faces, no bubbly fonts, no primary-color-everywhere |
| **Thrilling vibe** | Boss entrances, combo ON FIRE, vault opens — adrenaline moments |
| **Character polish** | Sharper layers, idle animation, equip transitions |
| **World map polish** | Parallax depth, node glow pulses, fog on locked worlds |
| **Home polish** | Character environment peek, gradient sky, ambient particles (subtle) |
| **Reward moments** | Coin fly, XP count-up, level up burst, chest open Lottie |
| **Exam Mode confirm** | Zero game bleed — audit every screen |
| **Micro-interactions** | Button press, tab switch, card lift — all refined |
| **Empty states** | Custom illustrations per context |
| **Loading states** | Skeleton screens everywhere (no spinners) |

### 4.3 Phase 3 — Performance Polish

| Task | Target |
|---|---|
| Home screen load | < 2s cold, 1 API call |
| Question load | < 500ms (cached) |
| World map scroll | 60fps, no jank |
| Character render | < 100ms layer composite |
| World visit load | < 2s environment reveal |
| WebSocket latency | < 200ms message delivery |
| App size | < 80MB APK |
| Memory | < 200MB during gameplay |
| Battery | No background polling |
| Image audit | All assets WebP, lazy loaded |
| API audit | No redundant calls, all paginated |
| Cache audit | TanStack Query stale times set per data type |

### 4.4 Phase 3 — Testing & Launch

| Step | Action |
|---|---|
| 3.1 | Full regression checklist (Phase 1 + 2 combined) |
| 3.2 | Maestro E2E: 10 critical flows on physical device |
| 3.3 | Performance profiling (Flipper / React DevTools) |
| 3.4 | Accessibility audit (font scale, contrast, screen reader) |
| 3.5 | Reduced motion audit |
| 3.6 | Security audit (no answer leakage, no coin exploits) |
| 3.7 | EAS Preview APK → internal testers (5+ devices) |
| 3.8 | Bug fix sprint — zero P0/P1 bugs |
| 3.9 | Play Store assets final (icon, feature graphic, 8 screenshots) |
| 3.10 | EAS Production AAB build |
| 3.11 | Google Play internal track → closed testing → production |
| 3.12 | Crashlytics monitoring first 72 hours |

### 4.5 Phase 3 Acceptance Checklist

- [ ] Visual polish approved by client on 3+ devices
- [ ] Gen Z aesthetic confirmed — NOT childish (client sign-off)
- [ ] 60fps on world map and game modes (mid-range Android)
- [ ] Zero game UI in Exam Mode (audit passed)
- [ ] Zero payment code in codebase (audit passed)
- [ ] Full regression: 100% Phase 1 + 2 checklists still pass
- [ ] Crash-free rate ≥ 99.5% in closed testing
- [ ] Play Store listing live
- [ ] Deployment runbook delivered
- [ ] Handoff session completed

---

## 9. Risk Prevention (Zero Mistakes Policy)

| Risk | Prevention |
|---|---|
| Half-built features | Phase gates — next phase blocked until checklist 100% |
| API overload | Home aggregate endpoint; pagination; cache policy enforced |
| Payment accidentally added | No billing SDK in dependencies; CI check script |
| Exam Mode game bleed | `sessionType` enum enforced client + server; Phase 4 audit |
| Unfair compete | Server generates question set; client cannot pick questions |
| Mock screens / fake 3D | Code review; GAMING-ARCHITECTURE.md honest status |
| R3F mistaken for final game | Unity Phase 2 gate before marketing as AAA |
| Database mess | One migration per module; never alter without migration |
| Untested deploy | Expo Preview APK required before production AAB |

---

## 10. Document Cross-References

| Topic | Document |
|---|---|
| What to build | `PRD.md` |
| When to build | `PHASE-PLAN.md` |
| Gaming / Unity strategy | `GAMING-ARCHITECTURE.md` |
| MY WORLD design | `MY_WORLD_GAME.md` |
| Economy formulas | `ECONOMY-SPEC.md` |
| Quest triggers | `QUEST-RULES.md` |
| Topics / slugs | `TOPIC-TAXONOMY.md` |
| Error handling | `EDGE-CASES.md` |
| Environments | `ENVIRONMENT.md` |
| How it looks | `UI-UX-DESIGN.md` |
| How it's structured | `ARCHITECTURE.md` |
| Contract terms | `PROJECT-SCOPE-CONTRACT.md` |

---

*End of Phase Plan*
