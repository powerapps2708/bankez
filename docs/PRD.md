# Product Requirements Document (PRD)
## WonderRank — Banking Exam Prep as a Personal Game World

| Field | Value |
|---|---|
| **Product Name** | WonderRank |
| **Version** | 4.0 |
| **Platform** | Android (React Native + Expo) + Unity (game layer) |
| **Target Release** | Google Play Store |
| **Testing** | Expo Dev Client → EAS Preview APK |
| **Deployment** | EAS Build → Google Play Store |
| **Payments** | **NONE — 100% free app. No IAP, ads, or subscriptions.** |
| **Build Plan** | [PHASE-PLAN.md](./PHASE-PLAN.md) — 4 phases (education + real game world) |
| **Gaming Architecture** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) — Unity integration strategy |
| **Document Owner** | Product Owner |
| **Last Updated** | August 24, 2026 |
| **Status** | Canonical Product Specification |

---

## 1. Executive Summary

WonderRank is a **banking exam preparation system** whose learning progression has been transformed into a **personal game world**.

It is NOT an MCQ app with XP, coins, and colorful buttons. It is a serious IBPS / SBI / RBI prep platform — daily PYQs, topic practice, mock tests, explanations, analytics — wrapped in a progression system where **your learning builds your character**, **your weakness becomes your next quest**, and **the syllabus becomes the game world**.

When it is time for a real exam, **the game disappears**. Exam Mode strips all game mechanics and delivers authentic timed mock conditions.

**Ultimate feeling:** *"I accidentally studied for 20 minutes because I wanted to unlock something."* — not *"I played a quiz app."*

**Visual feeling:** Gen Z gaming energy — thrilling, cinematic, premium — NOT childish or cartoonish.

---

## 1.1 Development Phases (Canonical)

> Full build order, checklists, and gates: **[PHASE-PLAN.md](./PHASE-PLAN.md)**  
> Gaming layer strategy: **[GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md)**

| Phase | Focus | Exit Rule |
|---|---|---|
| **Phase 1** | Educational app + foundational game systems | Core learning + economy + world APIs + R3F prototype |
| **Phase 2** | Real 3D world + character + arenas (Unity) | Unity MY WORLD playable; character rig + movement |
| **Phase 3** | Multiplayer + social worlds | Visit, invite, chat, live arena sync |
| **Phase 4** | Advanced world building + scale + launch polish | 100+ level content path; Play Store release |

**Phase 1 ships:** Auth, character, Daily Mission, Practice, Exam Mode, economy, skill tree, weakness quests, world map sessions, My World **backend**, locker API, R3F **prototype**.  
**Phase 2 ships:** Unity embed, 3D character, explorable MY WORLD, build UX, arena template, locker 3D preview.  
**Phase 3 ships:** Friend visits (realtime), invites, world/arena chat, multiplayer arenas, WebSocket gateway.  
**Phase 4 ships:** Land tier expansion, events, treasure chains, performance hardening, full QA, Google Play release.

---

## 1.5 Two-Layer Product Architecture

WonderRank has **two connected layers** — not one quiz app with game-like UI.

| Layer | Technology | Responsibility |
|---|---|---|
| **Education / App** | React Native + Expo | Auth, practice, tests, exam mode, profile, economy UI, social entry, settings |
| **Game World / Gameplay** | **Unity** (target) | 3D character, movement, MY WORLD, arenas, roaming, multiplayer presentation |

```
LEARN → ANSWER → EARN COINS + XP → UNLOCK → CUSTOMIZE CHARACTER
  → BUILD YOUR WORLD → PLAY WITH FRIENDS → COMPETE → WIN → EXPAND
```

The student's learning **must visibly affect** their game world. This is a core product principle.

**Current state (honest):** Layer 1 is substantially built. Layer 2 exists as an **R3F prototype** (`apps/mobile/components/world3d/`). Unity integration is **required work** — see GAMING-ARCHITECTURE.md §5.

**Anti-pattern (rejected):** Games implemented as static quiz cards, fake 3D UI, or RN-only open worlds pretending to be AAA quality.

---

## 1.2 Zero Payment Policy (Non-Negotiable)

```
The app is completely FREE. No exceptions.

❌ No in-app purchases        ❌ No subscriptions
❌ No ads                     ❌ No real-money coin packs
❌ No premium tier            ❌ No payment SDK in codebase

✅ Coins earned ONLY through learning and gameplay
✅ All cosmetics unlockable via coins or achievements
✅ All study content free for every user
```

---

## 1.3 Performance Policy (No API Overload)

```
✅ Home screen = 1 aggregated API call
✅ All lists paginated (default: 20 items)
✅ TanStack Query + MMKV client caching
✅ Questions cached locally during active session
✅ WebSocket ONLY for: arena, live compete, world chat
✅ Assets lazy-loaded; WebP format; < 200KB per image
✅ API p95 target: < 300ms
```

---

## 1.4 Canonical Spec Documents

| Document | Purpose |
|---|---|
| [PHASE-PLAN.md](./PHASE-PLAN.md) | Build order, phase checklists, gates |
| [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) | Two-layer architecture, Unity strategy, current→target comparison |
| [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) | MY WORLD game design, controls, prototype vs Unity target |
| [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) | Coins, XP, combo, streak, mastery formulas |
| [QUEST-RULES.md](./QUEST-RULES.md) | Weakness triggers, quest limits, lifecycle |
| [TOPIC-TAXONOMY.md](./TOPIC-TAXONOMY.md) | Skill tree slugs, import validation |
| [EDGE-CASES.md](./EDGE-CASES.md) | Network, session, exam failure behavior |
| [ENVIRONMENT.md](./ENVIRONMENT.md) | Dev/staging/prod, Expo vs Dev Client |

**Requirement IDs** (AUTH-01, etc.) describe *what* to build. *When* is defined only in PHASE-PLAN.md §5 and §31.

---

## 2. Product Principles

These five principles govern every product decision:

| # | Principle | Meaning |
|---|---|---|
| 1 | **YOUR LEARNING BUILDS YOUR CHARACTER** | Every correct answer, mastered topic, and completed quest visibly changes the player's character, gear, and world. Cosmetics tell the student's story. |
| 2 | **LOOK DIFFERENT. PLAY EQUAL.** | All competitors receive same questions, same count, same time, same rules. Cosmetics and gear NEVER affect academic or competitive performance. |
| 3 | **YOUR WEAKNESS BECOMES YOUR NEXT QUEST** | Mistakes create opportunities, not punishment. Weak topics surface as targeted quests (e.g., "Probability Vault"), not shame labels. |
| 4 | **THE SYLLABUS BECOMES THE GAME WORLD** | Maths, English, Reasoning map to explorable worlds with levels, bosses, treasure, and skill nodes — not flat topic lists. |
| 5 | **WHEN IT IS TIME FOR A REAL EXAM, THE GAME DISAPPEARS** | Exam Mode removes coins, combo, treasure, character HUD, and game animations. Serious minimal UI. Results feed back into mastery and quests. |

---

## 3. Core Product Loop

```
QUESTION
  ↓
CORRECT ANSWER
  ↓
🪙 COINS + XP (+ COMBO BONUS)
  ↓
SKILL MASTERY UPDATE
  ↓
QUEST / LEVEL / TREASURE UNLOCK
  ↓
CHARACTER + GEAR REWARD
  ↓
PERSONAL WORLD BUILD
  ↓
SHOW FRIENDS → COMPETE FAIRLY
  ↓
ACHIEVEMENT → MORE COINS → BIGGER WORLD
  ↓
EXAM MODE (serious prep) → MASTERY FEEDBACK
```

**Secondary loop (social):**
```
BUILD WORLD → INVITE FRIENDS → VISIT → ROAM → CHAT
  → ENTER ARENA → SAME QUESTIONS → WIN BY COINS → BUILD MORE
```

This is **LEARNING → ECONOMY → IDENTITY → CREATION → SOCIAL STATUS** — not generic gamification.

---

## 4. Problem Statement

Banking exam aspirants in India:
- Have scattered PYQ material across PDFs, YouTube, and coaching apps
- Struggle with **consistency** in daily practice
- Lack **peer motivation** during solo preparation
- Abandon traditional test apps after initial usage
- See weakness analytics as demoralizing, not actionable

**WonderRank solves this** by keeping the full educational foundation while making every session feel like meaningful progression in a world the student owns.

---

## 5. Target Audience

### Primary Users
- Age 20–30, preparing for IBPS PO/Clerk, SBI PO/Clerk, RBI Grade B
- Tier 2/3 city aspirants with limited coaching access
- Hindi/English bilingual users (UI: English; explanations may include Hindi — Post-Launch)

### Secondary Users
- Repeat aspirants focused on weak-topic remediation via quests
- WhatsApp study groups who already compete informally

---

## 6. Goals & Success Metrics

### Business Goals (MVP — 90 days post-launch)
| Goal | Metric | Target |
|---|---|---|
| User acquisition | Total installs | 5,000+ |
| Retention | D7 retention | ≥ 25% |
| Engagement | DAU / MAU | ≥ 30% |
| Daily Mission | Completion rate | ≥ 40% |
| Social | Users with ≥1 friend interaction | ≥ 20% |
| World | Users who place ≥1 building | ≥ 35% |
| Exam credibility | Mock test completions / MAU | ≥ 15% |

### UX Success Test
Every screen must answer:
1. What can I do?
2. What can I unlock?
3. Why should I continue?
4. What did I achieve?

---

## 7. Educational Foundation (Preserved — Do Not Remove)

These remain the **serious academic core**. All game systems sit on top of this foundation.

### 7.1 Target Exams
IBPS PO, IBPS Clerk, SBI PO, SBI Clerk, RBI Grade B, and similar banking recruitment exams.

### 7.2 Subjects
| Subject | Coverage |
|---|---|
| **Maths / Quant** | Arithmetic, Algebra, DI, Number Series, etc. |
| **English** | RC, Cloze, Error Spotting, Para Jumbles, Vocabulary, etc. |
| **Reasoning** | Puzzles, Seating, Syllogism, Inequality, Coding-Decoding, etc. |

### 7.3 Content Types
- **PYQs** — tagged by exam body, year, topic, difficulty
- **Topic Practice** — subject/topic/exam/year/difficulty filters
- **Explanations** — shown after answer (Practice, Mission, post-game review)
- **Bookmarks** — save questions for later
- **Full Mock Tests** — timed, negative marking where applicable
- **Sectional Tests** — single-subject timed tests
- **Scoring & Answer Review** — section-wise, topic-wise breakdown
- **Performance Analytics** — accuracy, time, subject/topic performance

### 7.4 Question Format
- Single-correct MCQ (4 options A–D)
- Fields: `question_text`, `options[]`, `correct_answer` (0-indexed), `explanation`, `subject`, `topic`, `exam_body`, `exam_year`, `difficulty` (easy/medium/hard)

### 7.5 Initial Content (MVP Minimum)

| Content | Phase 1 Gate | Public Launch |
|---|---|---|
| Maths PYQ | 200+ (dev/QA) | 500+ |
| English PYQ | 200+ | 500+ |
| Reasoning PYQ | 200+ | 500+ |
| Daily Missions pre-scheduled | 30 days | 30 days |
| Full mock tests | 3 | 5 |
| Sectional tests | 5 | 10 |
| Game question pools | — | Per world/level (Phase 2) |

### 7.6 Admin / CMS by Phase

**Phase 1 Admin must include:**
- Question CRUD, CSV/JSON bulk import (validated against TOPIC-TAXONOMY.md)
- Daily mission scheduling
- **Mock test + sectional test composition** (question selection, timer, negative marking)
- Reward rules editor
- Skill node management

**Phase 2 Admin adds:**
- Worlds, levels, bosses, treasure challenges
- Cosmetic catalog, building catalog
- Quest templates, achievement definitions
- Game mode configs

**All phases:**
- Reported question moderation
- All economy values data-driven — never hardcoded in UI

---

## 8. Character System

### 8.1 Overview
Every user has a **persistent 3D game character** (Unity target) that reflects their learning journey. Character customization is identity and social expression — **never academic advantage**.

**Quality bar:** Proper rigged 3D models with animation blending — NOT flat profile illustrations or blocky placeholders in production.

**Current implementation:** Layer-based 2D cosmetics + procedural block avatar in R3F prototype. Unity rig + Addressables is Phase 2 work.

### 8.2 Customization Categories

| Category | Options | Unlock Source |
|---|---|---|
| **Face** | Face shape, skin tone, eyes, eyebrows, nose, mouth, expressions | Starter + coins / achievements |
| **Hair** | Multiple lengths, curly/straight, sporty, premium styles | Coins / achievements |
| **Body / Outfits** | Casual, sporty, banker, futuristic, street, event | Coins / achievements |
| **Armor / Gear** | Starter, Bronze, Silver, Gold, Epic, Legendary, Boss rewards | Mastery / boss / achievement |
| **Accessories** | Glasses, headphones, caps, watches, backpacks | Coins / achievements |
| **Effects** | Glow, fire, lightning, aura, trails | Streak / combo / achievement |
| **Emotes** | Celebrate, taunt-safe emotes, victory poses | Coins / achievements |
| **Frames** | Streak, Challenger, Boss, Legendary | Achievement-based |

Catalog must be **data-driven** — new cosmetics addable without rewriting character logic (asset key + slot mapping).

### 8.2.1 Animation Quality (Unity Target)

Support smooth professional movement: idle, walk, run, sprint, jump, land, turn, interact, celebrate, emotes, victory, defeat.

Use rigging, animation state machines, blend trees, smooth transitions. Movement must not feel robotic.

| ID | Requirement |
|---|---|---|
| CHAR-09 | Unity animation controller with blend trees |
| CHAR-10 | Emote playback in world and arena |
| CHAR-11 | Victory/defeat sequences after game modes |

### 8.3 Cosmetic Rarity
COMMON → UNCOMMON → RARE → EPIC → LEGENDARY

**Rarity MUST NOT affect:** question difficulty, answer speed, scoring, competitive advantage.

### 8.4 Achievement-Based Cosmetics (Examples)
| Achievement | Cosmetic Reward |
|---|---|
| 500 Quant questions solved | Quant Master Armor |
| 20 friend challenge wins | Challenger Frame |
| 7-day streak | Flame Aura |
| 100 English questions | Wordsmith Accessory |
| Defeat Quant Boss | Boss Armor |

### 8.5 My Locker
**NOT a "Shop."** Purpose: **CUSTOMIZE · COLLECT · EQUIP**

| ID | Requirement |
|---|---|---|
| CHAR-01 | Character creation during onboarding (face, hair, starter outfit) 
| CHAR-02 | My Locker: browse owned cosmetics by category 
| CHAR-03 | Equip/unequip cosmetics with live preview 
| CHAR-04 | Character visible on Home, Profile, World, Arena 
| CHAR-05 | Achievement-based cosmetic unlocks 
| CHAR-06 | Coin-purchasable cosmetics (hair, outfits, accessories, effects) 
| CHAR-07 | Premium/rare cosmetic categories (event, legendary) 
| CHAR-08 | Character entrance animations 

---

## 9. Economy

### 9.1 Coins

**Earned primarily through learning.** Wrong answers NEVER remove coins.

| Source | Coin Reward |
|---|---|
| Correct — Easy | +5 |
| Correct — Medium | +10 |
| Correct — Hard | +15 |
| Boss question correct | +20 (configurable) |
| Daily Mission complete | +100 (configurable) |
| Quest complete | Variable (e.g., +50) |
| Boss victory | Major reward (configurable) |
| Challenge win | Based on same difficulty rules as all players |

**Combo bonus on coins** (see Section 10).

**Coins unlock:** hair, outfits, armor, accessories, effects, profile frames, map cosmetics, **world buildings and decorations**.

**Coins do NOT:** gate studying, create pay-to-win, or require real-money purchase for academic access.

### 9.2 XP

XP represents **learning progression** — not vanity.

| Source | XP |
|---|---|
| Correct answers | Per difficulty (admin-configurable) |
| Daily Mission complete | +120 (example) |
| Practice session complete | Session-based |
| Mock test complete | Test-based |
| Level / quest complete | Variable |
| Personal best | Bonus |
| Challenge participation | Participation XP |
| Reviewing explanations | Small bonus (encourage learning) |

**XP unlocks:** player levels, worlds, boss encounters, badges, skill nodes, special challenges, world expansion tiers.

### 9.3 What Coins Do NOT Do
- Block practice or studying
- Provide answer hints in competitive mode
- Increase accuracy or reduce timer
- Create paid loot boxes or gambling mechanics

| ID | Requirement |
|---|---|---|
| ECON-01 | Coin earn on every correct answer (difficulty-based) 
| ECON-02 | Combo multiplier on coin rewards 
| ECON-03 | XP earn across all learning activities 
| ECON-04 | Persistent coin + XP balances 
| ECON-05 | Coin spend in Locker + My World (no real-money coins) 
| ECON-06 | Admin-configurable reward tables 
| ECON-07 | Transaction log (earn/spend history) 

---

## 10. Combo System

Consecutive correct answers build combo:

```
x2 → x3 → x4 → x5 → x10 ON FIRE 🔥
```

| Combo | Coin Bonus Example |
|---|---|
| Normal correct (Medium) | +10 |
| 5 combo | +15 |
| 10 combo | +20 |

**Combo does NOT:** alter question difficulty, affect competitive question sets, or apply in Exam Mode.

Visual: combo counter on question screen; pulse animation at milestones; optional rising sound (see UI/UX doc).

| ID | Requirement |
|---|---|---|
| COMBO-01 | Track consecutive correct answers per session 
| COMBO-02 | Display combo multiplier on question HUD 
| COMBO-03 | Apply coin bonus based on combo tier 
| COMBO-04 | Reset combo on wrong answer (no penalty beyond reset) 
| COMBO-05 | "ON FIRE" state at x10 with distinct visual 
| COMBO-06 | Combo disabled in Exam Mode 

---

## 11. Skill Tree

### 11.1 Overview
A **visual game skill tree** — not a boring analytics graph. Each subject has its own tree.

```
QUANT
├── Arithmetic
│   ├── Percentages
│   ├── Ratio
│   └── Profit & Loss
├── Algebra
│   ├── Equations
│   └── Simplification
└── Data Interpretation
    ├── Tables
    ├── Charts
    └── Caselets
```

(Similar trees for English and Reasoning — see [TOPIC-TAXONOMY.md](./TOPIC-TAXONOMY.md) for full slug list including **Probability**.)

### 11.2 Node Data
Each node stores: mastery %, questions solved, accuracy, progression state, unlock status.

**Mastery formula:** See [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) §6.

### 11.3 Mastery Unlocks
- Targeted quests
- Treasure paths
- Badges
- Cosmetic rewards
- New world areas
- Boss access

### 11.4 Weakness → Quest Integration
When mastery drops or repeated errors occur on a node (e.g., Probability at 42%):

```
SKILL TO LEVEL UP
Probability — 42%
  → PROBABILITY VAULT (Quest)
```

| ID | Requirement |
|---|---|---|
| SKILL-01 | Visual skill tree per subject (Quant, English, Reasoning) 
| SKILL-02 | Node mastery % auto-calculated from attempts 
| SKILL-03 | Tap node → topic practice or quest launch 
| SKILL-04 | Mastery thresholds unlock quests, treasure, bosses 
| SKILL-05 | "Skills to Level Up" section (replaces "Weak Topics") 
| SKILL-06 | Auto-generate weakness quests from performance data 
| SKILL-07 | Skill tree accessible from Profile and Practice 
| SKILL-08 | Advanced branching / cross-subject nodes 
| SKILL-09 | Animated mastery fill on node completion 

---

## 12. Quest System

### 12.1 Quest Types

| Type | Trigger | Example |
|---|---|---|
| **Daily Mission** | Scheduled daily | "CRACK 10 PYQs · 7 min" → +100 coins, +120 XP |
| **Weakness Quest** | Repeated errors / low mastery | "PROBABILITY VAULT — 5 targeted Qs" |
| **Analytics Quest** | Performance trend | "Ratio accuracy dropped → RATIO QUEST" |
| **Improvement Quest** | Positive trend | "Improving at Puzzles → PUZZLE RUSH" |
| **World Quest** | World/level progression | "Clear Quant City Level 4" |
| **Treasure Quest** | Map exploration | Multi-step key hunt chains |
| **Boss Quest** | Milestone | "Defeat Quant Boss" |

### 12.2 Quest Lifecycle
```
DISCOVERED → ACTIVE → IN PROGRESS → COMPLETE → REWARD
```

Wrong answers during quests: gentle feedback + explanation. If weakness revealed → offer new quest opportunity. **Never shame.**

| ID | Requirement |
|---|---|---|
| QUEST-01 | Daily Mission (replaces "Daily Quiz" language) 
| QUEST-02 | Quest card on Home with title, progress, reward 
| QUEST-03 | Auto-generated weakness quests from skill data 
| QUEST-04 | Quest completion rewards (coins, XP, unlocks) 
| QUEST-05 | "NEW QUEST DISCOVERED" notification/modal 
| QUEST-06 | Quest history in Profile 
| QUEST-07 | Multi-step treasure quest chains 

---

## 13. World Map

### 13.1 Overview
The syllabus IS the game world. Architecture must support **100+ future levels** — do not hardcode 20.

### 13.2 Worlds (MVP + Expandable)

| World | Theme | Subject Focus |
|---|---|---|
| World 1 | Starter Station | Onboarding / mixed easy |
| World 2 | Quant City | Maths |
| World 3 | Reasoning Road | Reasoning |
| World 4 | English Avenue | English |
| World 5 | Speed Arena | Speed game modes |
| World 6 | Banking District | Mixed PYQ |
| World 7 | Master Vault | Hard / mixed |
| World 8 | Bank Tower | Boss / endgame |

### 13.3 Level Types (Per World)
- Normal levels
- Challenge levels
- Bonus levels
- Treasure levels
- Secret paths (Post-Launch)
- Boss encounters
- Unlockable areas

| ID | Requirement |
|---|---|---|
| WORLD-01 | Scrollable / explorable world map with glowing nodes 
| WORLD-02 | Min 20 playable levels across worlds (MVP) 
| WORLD-03 | Data-driven level config (admin: world, type, questions, rewards) 
| WORLD-04 | Boss levels at milestones 
| WORLD-05 | Level unlock gated by XP / mastery / prior level 
| WORLD-06 | Treasure levels embedded in map 
| WORLD-07 | Secret paths 
| WORLD-08 | 100+ level architecture (schema + admin, content over time) 

---

## 14. Treasure System

Treasure is NOT simply "answer 5 questions → chest."

### 14.1 Treasure Mechanics

| Mechanic | Description |
|---|---|
| **Key Hunts** | Solve questions → find key → unlock path |
| **Secret Paths** | Choose correct route → hidden area |
| **Locked Rooms** | Complete room challenge → entry |
| **Hidden Chests** | Exploration reward |
| **Vaults** | Topic-themed (e.g., Probability Vault) |
| **Mini Puzzles** | Short challenge sequences |
| **Multi-Step Chains** | Key → route → room → Golden Vault |
| **Legendary Vaults** | Rare, high-reward (Post-Launch) |

### 14.2 Example Chain
```
Solve questions → KEY FOUND
  → Choose correct route → SECRET ROOM
    → Complete room challenge → GOLDEN VAULT
      → Reward: coins + XP + cosmetic / badge / map unlock
```

No gambling-like mechanics. Rewards are deterministic based on completion.

| ID | Requirement |
|---|---|---|
| TRES-01 | Treasure levels on world map 
| TRES-02 | Key-found → unlock flow 
| TRES-03 | Chest opening reward reveal animation 
| TRES-04 | Vault challenges tied to skill nodes 
| TRES-05 | Multi-step treasure chains 
| TRES-06 | Legendary vaults 

---

## 15. Game Modes

Reusable game-mode engines — used in World Map, Arena, and Quick Play. These must become **actual playable modes** inside arenas/worlds (Unity), not static quiz cards with game-like chrome.

| Mode | Rules |
|---|---|
| **Speed Run** | 60 seconds, maximize correct |
| **Survival** | 3 mistake shields; wrong answer removes shield |
| **Boss Battle** | Boss HP; correct = damage; wrong = setback; VFX + camera feedback on victory |
| **Treasure Hunt** | Keys, paths, vaults, multi-step chains |
| **Time Attack** | Complete N questions in time limit |
| **Accuracy Challenge** | Maximize accuracy over N questions |
| **Combo Challenge** | Maximize combo streak |
| **Vault Challenge** | Topic-focused vault run |
| **Boss Rush** | Sequential bosses |
| **Friend Challenge** | Same questions, same time, most coins wins |
| **Weekend Tournament / Events** | Scheduled events |

**Boss battles** must feel like game encounters: HP bar, hit effects, boss animations, victory sequence — not a plain question list.

| ID | Requirement |
|---|---|---|
| GAME-01 | Reusable GameMode engine (config-driven) |
| GAME-02 | Speed Run mode |
| GAME-03 | Survival mode (3 shields) |
| GAME-04 | Boss Battle (HP system + presentation) |
| GAME-05 | Treasure Hunt mode |
| GAME-06 | Quick Play entry from Home |
| GAME-07 | Time Attack, Accuracy, Combo, Vault, Boss Rush |
| GAME-08 | Weekend events |
| GAME-09 | Modes playable inside Unity arena scenes (Phase 2+) |
| GAME-10 | 100+ data-driven levels — no per-level hardcoding |

---

## 16. Exam Mode

**Critical for academic credibility.** When the game disappears:

### 16.1 Exam Mode Rules
**Removed:** coins during solving, power-ups, treasure, character distraction, game animations, combo, game HUD.

**Present:** real question count, real timer, negative marking where applicable, serious minimal UI, submit / auto-submit, result, full answer review.

### 16.2 Example Entry
```
IBPS PO MOCK
100 QUESTIONS · 60 MINUTES · -0.25 NEGATIVE MARKING
[ START EXAM ]
```

### 16.3 Post-Exam
- "RETURN TO WORLD" CTA
- Results update: skill mastery, recommendations, quest generation, progression

| ID | Requirement |
|---|---|---|
| EXAM-01 | Distinct Exam Mode UI (minimal, no game elements) 
| EXAM-02 | Full mock tests run in Exam Mode 
| EXAM-03 | Sectional tests run in Exam Mode 
| EXAM-04 | Negative marking support (configurable per test) 
| EXAM-05 | Auto-submit on timer expiry 
| EXAM-06 | Scorecard + section/topic breakdown 
| EXAM-07 | Answer review with explanations 
| EXAM-08 | Post-exam mastery + quest recommendations 
| EXAM-09 | Test history and trend 

---

## 17. Competitive Mode

### 17.1 Fairness Rule (Non-Negotiable)
All competitors receive:
- **SAME questions**
- **SAME question count**
- **SAME time limit**
- **SAME scoring rules**

Cosmetics, gear, world buildings → **ZERO gameplay influence**.

### 17.2 Winner Determination
**Winner = MOST COINS** earned during the match (coins from same difficulty values for everyone).

Example podium:
```
Rahul — 90 coins 🥇
Amit  — 80 coins 🥈
Priya — 70 coins 🥉
```

Display: **LOOK DIFFERENT. PLAY EQUAL.**

### 17.3 Features
| ID | Requirement |
|---|---|---|
| COMP-01 | Create challenge (subject, count, time, difficulty) 
| COMP-02 | Invite link / code + friend invite 
| COMP-03 | Same question set for all participants (server-authoritative) 
| COMP-04 | Live coin-based leaderboard during match 
| COMP-05 | Podium + shareable result card 
| COMP-06 | Friend list (add, accept, remove, block, report) 
| COMP-07 | Rematch option 
| COMP-08 | Async challenges 
| COMP-09 | Weekly friend activity feed 
| COMP-10 | Spectator mode (watch + react, no influence) 

---

## 18. My World (Personal Player World)

### 18.1 Core Idea
Every player owns a **personal customizable space** built with coins earned through learning.

```
QUESTIONS → CORRECT → COINS → BUILD → CUSTOMIZE → SHOW → SOCIAL RECOGNITION
```

**Emotional goal:** *"I built this because I actually earned these coins."*

NOT a shop. NOT a profile page. **MY space.**

### 18.2 Personal Land Progression

| Player Level | Land Evolution |
|---|---|
| Lv 1 | 🌱 Small Starter Plot |
| Lv 5 | 🏡 Starter House |
| Lv 10 | 🌳 Expanded Garden |
| Lv 15 | 🏘️ Personal Street |
| Lv 20 | 🏙️ Small Neighborhood |
| Lv 30 | 🌆 Personal District |
| Lv 40+ | 🏰 Advanced City |

Unlocked through **real learning progression** — not endless grinding.

### 18.3 Building System
Spend earned coins to place: house, rooms, garden, trees, fountains, walls, bridges, streets, lights, towers, cafes, libraries, training arenas, treasure rooms, statues, display areas, special landmarks.

**Mobile-first:** decorate + build + flex — NOT a complex city simulator.

Placement: position, rotation, size (where appropriate), color/material variants, paths, landscaping, themes, lighting.

### 18.4 Learning → Building Connection

| Learning Achievement | World Unlock |
|---|---|
| Master Percentages | Percentage Observatory |
| Master Data Interpretation | Data Tower |
| Master Reasoning | Logic Lab |
| Master English | Word Library |
| Defeat Quant Boss | Quant Boss Trophy |
| 10,000 questions solved | Hall of Knowledge |
| 25 friend wins | Challenger Arena |
| 30-day streak | Flame Fountain |

### 18.5 World Trophies
Physical trophies/statues placeable in world: Quant Master, Boss, Streak, Treasure Hunter, Champion, Knowledge, Challenge Winner.

### 18.6 Showcase
**SHOW MY WORLD** — visitors see character, buildings, trophies, achievements, rare items, world level, questions solved, major wins.

| ID | Requirement |
|---|---|---|
| MYW-01 | Personal world with starter plot 
| MYW-02 | Build / place / decorate with earned coins 
| MYW-03 | Building catalog (admin-managed, coin prices) 
| MYW-04 | Achievement-unlocked landmarks + trophies 
| MYW-05 | World level tied to player level / progression 
| MYW-06 | Showcase view for own world 
| MYW-07 | No pay-to-win / no academic advantage from buildings 
| MYW-08 | Expanded land tiers 
| MYW-09 | Advanced themes and rare landmarks 

---

## 19. My World — Social & Multiplayer Layer

The world is a **social space** — not a generic social network.

### 19.1 Core Social Loop
```
BUILD → INVITE → VISIT → ROAM → CHAT → ENTER ARENA → PLAY → WIN → SHOW RESULT → BACK TO WORLD
```

### 19.2 World Visibility
| Setting | Access |
|---|---|
| Public | Anyone can visit |
| Friends Only | Accepted friends |
| Invite Only | Active invitation required |
| Private | Explicit invite only |

### 19.3 World Entry (Visitor Experience)
NOT a profile page. Actual world view:

```
"Entering Rahul's World..."
RAHUL'S WORLD
[Character in environment — house, garden, trophies, arena]
Visitor HUD: Rahul · Lv 18 · 🔥 12 streak · 🏆 18 achievements
[ EXPLORE ] [ CHAT ] [ ARENA ] [ VIEW PROFILE ]
```

### 19.4 Free Roam

Visitors navigate a **real explorable 3D environment** (Unity target): walk, run, look around, inspect buildings, trophies, and arena.

- Tap objects → inspect achievement / learning connection
- Emote and interact — not forced into quiz immediately
- Owner can lock world/arena (🔒 ARENA LOCKED — invite only)

**Current prototype:** R3F third-person MY WORLD on device; full social visit sync is Phase 3.

**Rejected:** Static profile page pretending to be a world visit.

### 19.5 Messaging
| Type | Scope |
|---|---|
| **World Chat** | Session-based, visible to visitors in same world |
| **Private Chat** | One-to-one between friends |

Text + emoji + quick reactions. No voice/video in MVP.

### 19.6 Chat Safety
### 8. Chat Safety (Phase 2 — MVP)

| Rule | Implementation |
|---|---|
| Max message length | 500 characters |
| Rate limit | 10 messages/minute/user |
| Profanity filter | Post-Launch — MVP uses report-only |
| Report flow | Flag stored in admin queue; user gets "Report submitted" |
| Block | Immediate; blocked user removed from world session |
| Message retention | World chat: session only (not persisted > 24h) |
| Private chat | Persisted 90 days |

See [EDGE-CASES.md](./EDGE-CASES.md) §8.

---

### 19.7 Personal Arena
Dedicated area in each world. Owner configures: game mode, question count, time, subject, difficulty, player access.

Arena states: OPEN · FRIENDS ONLY · INVITE ONLY · LOCKED

Arena launches **existing reusable game-mode engines**. Same fairness rules apply.

### 19.8 Arena Flow
```
WORLD EXPLORATION → ARENA LOBBY → READY → START → GAME → RESULTS → BACK TO WORLD
```

### 19.9 Social Reactions
Positive only: 🔥 👏 🤯 🏆 💎 — no dislike, no humiliation rankings.

| ID | Requirement |
|---|---|---|
| SOC-01 | World visibility settings 
| SOC-02 | Invite to world (individual / multiple friends) 
| SOC-03 | Visit friend's world (spatial view, not profile) 
| SOC-04 | Free roam + tap-to-inspect objects 
| SOC-05 | Visitor presence indicators 
| SOC-06 | World chat (session-based) 
| SOC-07 | Private messaging between friends 
| SOC-08 | Personal arena build + configure 
| SOC-09 | Arena lock / privacy controls 
| SOC-10 | Arena lobby + launch game modes 
| SOC-11 | Fair multiplayer scoring in arena 
| SOC-12 | Block / report / kick / mute 
| SOC-13 | World entry transition animation 
| SOC-14 | Positive reactions on worlds 
| SOC-15 | Spectator mode in arena 
| SOC-16 | Scheduled world events 
| SOC-17 | World discovery / explore page 
| SOC-18 | Clubs / squads 

---

## 20. Authentication & Onboarding

| ID | Requirement |
|---|---|---|
| AUTH-01 | Sign up via phone OTP or Google Sign-In 
| AUTH-02 | Onboarding: target exam selection 
| AUTH-03 | Onboarding: subject focus 
| AUTH-04 | Onboarding: display name + character creation 
| AUTH-05 | JWT session management 
| AUTH-06 | Guest mode (limited, no social/compete) 

---

## 21. Practice Mode

Calm, focused UI — distinct from high-energy game modes.

| ID | Requirement |
|---|---|---|
| PRAC-01 | Browse by subject: Maths / English / Reasoning 
| PRAC-02 | Filter: topic, exam year, difficulty 
| PRAC-03 | Untimed; instant feedback + explanation 
| PRAC-04 | Coin + XP on correct (no combo pressure) 
| PRAC-05 | Bookmarks 
| PRAC-06 | Launch from skill tree node 
| PRAC-07 | Session summary with mastery update 
| PRAC-08 | "Recommended Quest" banner from analytics 

---

## 22. Home Screen

**NOT a dashboard.** First question Home answers: **"WHAT CAN I PLAY RIGHT NOW?"**

### 22.1 Layout (Top → Bottom)

| Section | Content |
|---|---|
| **Player Bar** | Character avatar, level, XP bar, coins, streak |
| **Current Quest** | Active quest title, progress, reward, [Continue] |
| **Continue Journey** | World map thumbnail, current world/level, next unlock |
| **Quick Play** | Speed Run · Survival · Treasure · Boss |
| **Friend Activity** | Challenges, visits, rematch prompts |
| **Next Unlock** | Upcoming cosmetic / treasure / level preview |

| ID | Requirement |
|---|---|---|
| HOME-01 | Adventure hub layout (not card dashboard) 
| HOME-02 | Player bar with character + currencies 
| HOME-03 | Current Quest / Daily Mission card 
| HOME-04 | Continue Journey world snippet 
| HOME-05 | Quick Play row 
| HOME-06 | Friend activity feed 
| HOME-07 | Next Unlock teaser 
| HOME-08 | Tap character → Profile; tap world → World Map 

---

## 23. Profile (Player Card)

Profile = **PLAYER CARD** — not a stats spreadsheet.

### 23.1 Sections
```
CHARACTER (equipped cosmetics, level, streak, coins)
  ↓
MY WORLD (enter / showcase)
  ↓
MY SKILLS (skill tree entry)
  ↓
ACHIEVEMENTS
  ↓
MY LOCKER
  ↓
COLLECTION (badges, trophies, rare items)
  ↓
BOOKMARKS
  ↓
CHALLENGE HISTORY
  ↓
SETTINGS
```

**"Skills to Level Up"** replaces **"Weak Topics."**

| ID | Requirement |
|---|---|---|
| PROF-01 | Player Card with equipped character 
| PROF-02 | My Skills entry → skill tree 
| PROF-03 | Achievements list with cosmetic rewards shown 
| PROF-04 | My Locker entry 
| PROF-05 | Collection (badges, trophies) 
| PROF-06 | Personal records (best combo, fastest speed run, etc.) 
| PROF-07 | Questions solved, accuracy, streak 
| PROF-08 | Bookmarks 
| PROF-09 | Challenge history 
| PROF-10 | Settings (notifications, exam target, privacy, sound) 

---

## 24. Analytics

Keep full educational analytics. **Analytics drives gameplay** — not passive graphs.

| Data | Gameplay Action |
|---|---|
| Ratio accuracy dropped this week | → RATIO QUEST offered |
| Improving at Puzzles | → PUZZLE RUSH suggested |
| Low DI mastery | → DI Vault quest |
| Strong English streak | → English Avenue level unlock hint |

Analytics answers: **WHAT SHOULD I PLAY NEXT?**

| ID | Requirement |
|---|---|---|
| ANLY-01 | Accuracy, avg answer time, questions attempted 
| ANLY-02 | Subject + topic performance 
| ANLY-03 | Streak + personal bests 
| ANLY-04 | Analytics → quest recommendation engine 
| ANLY-05 | Trend over time (7/30 day) 
| ANLY-06 | Post-exam mastery update 

---

## 25. Notifications

Game invitations — not guilt.

| Good ✅ | Avoid ❌ |
|---|---|
| "Your Daily Quest is ready ⚡" | "You haven't studied" |
| "Aman challenged you 👀" | "You're falling behind" |
| "One win away from your next badge" | "Don't waste your time" |
| "Rahul invited you to his world 🌆" | Excessive / spammy |
| "A new treasure is waiting" | Shame-based streak loss alerts |

All notifications must be **actionable**. Rate-limited.

| ID | Requirement |
|---|---|---|
| NOTIF-01 | Daily Quest reminder (user-configurable time) 
| NOTIF-02 | Challenge / arena invite 
| NOTIF-03 | World visit / reaction 
| NOTIF-04 | Quest discovered / badge unlocked 
| NOTIF-05 | Streak milestone (positive framing) 
| NOTIF-06 | User can mute categories 

---

## 26. Prohibited Mechanics

**Do NOT implement:**

| Prohibited | Reason |
|---|---|
| Pay-to-win | Academic integrity |
| Paid academic boosts | Fairness |
| Paid loot boxes | Ethics / Play Store |
| Gambling-like treasure | Ethics |
| Energy system blocking study | Learning first |
| Forced wait to practice | Learning first |
| Toxic leaderboards | Student wellbeing |
| Shame-based streak loss | Motivation |
| Excessive notifications | Trust |
| Fake / meaningless rewards | Integrity |
| Meaningless grinding | Learning connection |
| Cosmetic gameplay advantage | LOOK DIFFERENT. PLAY EQUAL. |

**Students must ALWAYS be allowed to study more.**

---

## 27. Navigation

### 27.1 Bottom Tabs — Phase 1 vs Phase 2

**Phase 1 (3 active + 2 locked):**

| Tab | Phase 1 State | Phase 2 State |
|---|---|---|
| **Home** | ✅ Active — Player bar, daily mission, basic layout | ✅ Full adventure hub |
| **Practice** | ✅ Active | ✅ Active |
| **Tests** | ✅ Active — Exam Mode | ✅ Active |
| **Compete** | 🔒 Locked — teaser "Unlocks Phase 2" | ✅ Active |
| **Games** | 🔒 Locked — teaser "Unlocks Phase 2" | ✅ Active |

Locked tabs: visible but tap shows unlock teaser modal — not empty/crash.

### 27.2 Tab Purposes (Phase 2+)

| Tab | Purpose |
|---|---|
| **Home** | Adventure hub |
| **Practice** | Focused study |
| **Tests** | Exam Mode entry |
| **Compete** | Friend challenges |
| **Games** | World map + game modes |

### 27.3 Character Customization by Phase

| Phase | Allowed |
|---|---|
| **Phase 1** | Create character in onboarding; view on Home/Profile; My World R3F prototype |
| **Phase 2** | Full My Locker + Unity 3D character preview; equip/purchase with coins |
| **Phase 3** | Emotes, effects, visit others' worlds with your character |
| **Phase 4** | Legendary cosmetics, event skins, full animation set |

### 27.4 Accessed via Home / Games / Profile (No New Tabs)

- My Locker / Character (Phase 2)
- Skill Tree
- World Map (Games tab, Phase 2)
- My World (Phase 2)
- Treasure (Phase 2)

Profile accessible via avatar tap anywhere.

---

## 28. Data Architecture (Product Models)

Reusable, data-driven entities:

| Model | Purpose |
|---|---|
| User | Account, profile, target exam |
| Character | Avatar config, equipped cosmetics |
| Cosmetic | Catalog item (category, rarity, unlock rules) |
| Inventory | Owned cosmetics |
| Currency | Coin balance, transactions |
| XP / Level | Progression |
| Skill | Skill tree node definition |
| SkillMastery | Per-user node state |
| Quest | Quest template + active instance |
| QuestProgress | User quest state |
| World | World map definition |
| Level | Level within world |
| Treasure | Treasure challenge definition |
| Boss | Boss configuration |
| GameMode | Reusable mode config |
| Mission | Daily mission schedule |
| Challenge | Friend/arena competition |
| Reward | Reward table entries |
| Achievement | Achievement definitions |
| Building | World building catalog |
| WorldLayout | User's placed buildings |
| WorldSession | Multiplayer visit session |
| Message | Chat messages |
| Question | Shared across all modes |

**Question data is reused across:** Practice, Daily Mission, Games, Bosses, Competitions, Exam Mode, Arena.

---

## 29. User Flows

### 29.1 New User → First Quest Complete
```
Splash → Login → Onboarding (exam + subjects + character create)
→ Home → Daily Mission "CRACK 10 PYQs"
→ Questions (coins + combo) → MISSION COMPLETE (+coins, +XP, streak)
→ Weakness detected → NEW QUEST DISCOVERED → Home
```

### 29.2 Weakness → Mastery
```
Wrong Probability Q → Explanation shown
→ "PROBABILITY VAULT" quest discovered
→ Complete 5 targeted Qs → +50 coins, +100 XP, mastery 42%→61%
→ Skill tree node glows → optional cosmetic unlock
```

### 29.3 Exam Mode
```
Tests → IBPS PO Mock → EXAM MODE (minimal UI)
→ 100 Q / 60 min / -0.25 neg → Submit → Scorecard → Review
→ RETURN TO WORLD → mastery updated → new quest suggested
```

### 29.4 Fair Competition
```
Compete → Create 10Q/5min Maths → Share
→ Friends join → Same questions served → Live coin leaderboard
→ Rahul 90 / Amit 80 → Podium → Rematch?
```

### 29.5 My World Social
```
Home → My World → Build tower (coins spent)
→ Invite Amit → Amit joins → Roam → Chat
→ Enter Arena → 4 players ready → Speed Run → Results → Explore more
```

### 29.6 Full Player Journey
```
Wrong answer → Learn why → Quest discovered → Master topic
→ Earn coins → Unlock gear → Customize character
→ Build world → Friend visits → Arena compete fairly
→ Exam Mode serious prep → Mastery feeds back → New world unlock
→ ONE MORE ROUND
```

---

## 30. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Cold start < 3s; question load < 1s; world load < 2s |
| Offline | Cache daily mission + bookmarked Qs; queue coin/XP sync |
| Security | JWT, HTTPS, server-authoritative competitive scoring |
| Scalability | 10K concurrent; lightweight world sync (presence, chat, arena only) |
| Fairness | Server-side question set generation for all competitive modes |
| Accessibility | Font scaling, contrast, reduced motion support |
| Analytics | Firebase Analytics + Crashlytics |
| Compliance | Privacy policy, terms, Play Store data safety |

---

## 31. Feature → Phase Map

> Detailed build order and checklists: **[PHASE-PLAN.md](./PHASE-PLAN.md)**

### Phase 1 — Foundation + Core Learning
| Feature | Priority |
|---|---|
| Auth + onboarding + character create 
| Practice (3 subjects, filters, explanations, bookmarks) 
| Exam Mode (full + sectional mocks, review) 
| Daily Mission + streak 
| Coins + XP + combo 
| Skill tree + mastery 
| Weakness → quest auto-generation 
| Home v1 (player bar + current quest) 
| Profile v1 + bookmarks + settings 
| Admin CMS v1 (questions, import, missions) 
| Home aggregate API (1 call) 

### Phase 2 — Game World + Identity + Social
| Feature | Priority |
|---|---|
| World map (8 worlds, 20+ levels, 100+ architecture) 
| Game modes: Speed Run, Survival, Boss, Treasure 
| Character + My Locker (full) 
| Achievements + achievement cosmetics 
| Home adventure hub (full) 
| Profile player card (full) 
| Compete (fair, coin-based winner) 
| My World (build, decorate, showcase) 
| World visit + roam + world chat 
| Arena multiplayer 
| Friends + private chat + block/report 
| Push notifications 
| Admin CMS v2 (worlds, cosmetics, buildings, quests) 

### Phase 3 — Polish + Launch (NO NEW FEATURES)
| Task | Priority |
|---|---|
| Gen Z visual polish (thrilling, NOT childish) 
| Animation + Lottie + haptics + sound refinement 
| Performance optimization (60fps, API audit) 
| Full regression QA (Phase 1 + 2 checklists) 
| Expo Preview APK → Google Play production 
| Play Store assets + deployment runbook 

### Post-Launch (Not in Phase 1–3)

- Rematch, async challenges, spectator mode
- Secret paths, legendary vaults, multi-step treasure chains
- Guest mode, Hindi UI, study squads, world discovery page
- iOS, current affairs, seasonal events, weekend tournaments

---

## 32. Out of Scope (All Phases)

- iOS App Store
- **Any real-money payments, subscriptions, ads, or IAP**
- Paid loot boxes or gambling mechanics
- AI-generated questions
- Voice/video chat
- Global unmoderated chat
- Energy gates blocking study
- Desktop / web student app (web may be used for dev testing only)
- **Cosmetic gameplay advantages** in competitive modes
- Claiming AAA graphics before Unity assets ship

**In scope (updated):** Unity-based 3D MY WORLD, arenas, multiplayer, explorable social worlds — see GAMING-ARCHITECTURE.md.

---

## 33. Acceptance Criteria (Launch — After Phase 4)

**Phase 1 gate:** All Phase 1 checkboxes in PHASE-PLAN.md ✅  
**Phase 2 gate:** Unity MY WORLD MVP + character movement ✅  
**Phase 3 gate:** Multiplayer visit + arena sync ✅  
**Phase 4 gate (Launch):**

- [ ] Gen Z UI approved — thrilling, premium, NOT childish
- [ ] Unity world smooth on mid-range Android (target 60fps; 30fps fallback tier)
- [ ] Home loads in 1 API call (< 300ms p95)
- [ ] Exam Mode: zero game UI (audit passed)
- [ ] Zero payment code in codebase (audit passed)
- [ ] Server-authoritative coins/XP/match results (audit passed)
- [ ] Full Phase 1–3 regression still passes
- [ ] Tested on Expo Preview APK (5+ physical devices)
- [ ] EAS Production AAB on Google Play Store
- [ ] Crash-free rate ≥ 99.5% in closed testing
- [ ] Deployment runbook + handoff delivered

---

## 34. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Half-built features across phases | Phase gates — next phase blocked until 100% checklist |
| Feels like quiz app with game skin | Unity gameplay layer; immersive world contrast |
| R3F prototype mistaken for final game | GAMING-ARCHITECTURE.md §5 honest status; Phase 2 Unity gate |
| Unity scope creep in Phase 1 | Phase gates; R3F prototype only until Unity MVP |
| API overload | Aggregate endpoints, pagination, cache policy enforced |
| Payment accidentally added | No billing SDK; CI dependency audit |
| Exam Mode game bleed | `sessionType` enforced client + server; Phase 3 audit |
| Competitive unfairness | Server-authoritative question sets |
| Mock screens in production | Code review: no hardcoded data in prod screens |
| Untested Play Store deploy | Expo Preview APK required before production AAB |
| Database disorganization | One migration per module; schema in ARCHITECTURE.md |
| Scope creep in Phase 3 | Phase 3 = polish only — enforced in PHASE-PLAN.md |

---

## Appendix A: Glossary

| Term | Definition |
|---|---|
| PYQ | Previous Year Question |
| Daily Mission | Daily curated quest (replaces "Daily Quiz" UX language) |
| Quest | Targeted learning objective with rewards |
| Vault | Topic-themed treasure/quest challenge |
| Exam Mode | Game-free serious test environment |
| My World | Player-owned buildable personal space |
| Arena | Multiplayer game area within a player's world |
| Locker | Cosmetic inventory (not a shop) |
| Combo | Consecutive correct answer multiplier |
| Mastery | Skill tree node completion percentage |

---

*End of PRD*
