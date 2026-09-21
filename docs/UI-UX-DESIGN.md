# UI/UX Design Document
## WonderRank — Banking Exam Prep as a Personal Game World

| Field | Value |
|---|---|
| **Version** | 4.0 |
| **Platform** | Android (React Native / Expo) + Unity (game layer) |
| **Design Tool** | Figma (app) · Blender + Unity (game assets) |
| **Build Plan** | [PHASE-PLAN.md](./PHASE-PLAN.md) — 4 phases |
| **Gaming Strategy** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) |
| **Last Updated** | August 24, 2026 |
| **Status** | Canonical Visual & Interaction Specification |

---

## 1. Design Vision

**WonderRank is a premium Gen Z mobile game × fintech polish × educational clarity.**

It must NOT feel like:
- A **childish cartoon** app (no bubbly mascots, no kindergarten colors)
- A generic quiz app with colorful buttons
- A corporate banking dashboard
- A spreadsheet analytics tool
- A dark esports UI

It MUST feel like:
> *A real banking exam preparation system whose learning progression has been transformed into a personal game world.*

**Ultimate UX feeling:** *ONE MORE ROUND.*  
**Visual feeling:** *Thrilling. Cinematic. Gen Z. Premium.* — like a mobile game you'd actually want to open.

### 1.0.2 Two UI Modes (Intentional Contrast)

WonderRank deliberately looks **different** in study vs game contexts:

| Context | Feel | Engine |
|---|---|---|
| **Exam Mode** | Serious, minimal, zero game chrome | React Native |
| **Practice / Mission** | Calm, focused | React Native |
| **Home / Profile** | Premium adventure hub | React Native |
| **MY WORLD / Arena** | Immersive, cinematic, explorable | **Unity** (target) |
| **Boss / Compete** | High energy, dramatic feedback | RN session UI + game VFX |
| **Treasure** | Mysterious, discovery | RN + Unity environments (Phase 2+) |

Do **not** make the entire app look like a game. The contrast reinforces credibility for exam prep.

### 1.0.3 Gen Z Gaming Aesthetic (Canonical)

This is the target look for **Phase 3 polish** and the design direction from **Phase 1** (base tokens set early, refined later).

| Attribute | Direction |
|---|---|
| **Vibe** | Thrilling, confident, late-night grind energy — NOT cute |
| **Audience feel** | 20–25 year old preparing for IBPS — treats app like a game they'd flex |
| **Color mood** | Dark cinematic bases + neon blue/purple/cyan highlights + gold reward bursts |
| **Typography** | Bold, tight, modern — Inter/Poppins/Satoshi. No rounded comic fonts |
| **Character style** | Rigged 3D game characters (Unity) — stylized semi-realistic, NOT chibi |
| **Environments** | Premium mobile game worlds — Unity lighting & composition |
| **Motion** | Fast, punchy, satisfying — combo fire, coin fly, boss hit |
| **Reference mood** | Premium mobile RPG × fintech app × Spotify-dark-mode energy |
| **Anti-reference** | Duolingo owl cute, CBSE textbook, Paytm blue dashboard, Roblox childish |

**Gen Z copy tone:** Direct, confident, slightly playful — *"You're on fire 🔥"* not *"Great job little learner!"*

### 1.0.4 Design Delivery by Phase

| Phase | Design Deliverable |
|---|---|
| **Phase 1** | App tokens, practice, exam, mission, home v1, R3F world **prototype** UI |
| **Phase 2** | Unity world HUD, 3D character, arena, locker 3D preview, game mode presentation |
| **Phase 3** | Social overlays (chat, invites, presence), multiplayer arena UI |
| **Phase 4** | Full Gen Z polish, VFX, sound, haptics, Play Store assets |

**Rule:** Exam and Practice layouts stay stable — game polish must not bleed into Exam Mode.

### 1.0.5 Phase 1 Design Tokens (Set Early — Gen Z Base)

Phase 1 must ship with dark-mode-ready tokens (not plain white ed-tech):

| Token | Phase 1 Value |
|---|---|
| Background | `#0F1117` (Home, Games) / `#F5F7FA` (Practice, Exam) |
| Brand Blue | `#1B4DFF` |
| Neon accent | `#06B6D4` |
| Reward Gold | `#FFB020` |
| Typography | Inter SemiBold headings — no comic fonts |

Phase 3 refines glow, particles, Lottie — not base structure.

---

High quality visuals must NOT overload device or API:

```
✅ Use SVG/PNG/WebP assets — never unoptimized PNGs
✅ Max 200KB per image asset; lazy load off-screen art
✅ Lottie for complex animations (not GIF/video)
✅ Particle effects: max 20 particles on screen
✅ Parallax: max 3 layers on world map
✅ Character: pre-composite layers client-side (no API per layer)
✅ Blur/glow: use CSS-style RN shadows, not heavy shaders
✅ World environment: static background + animated overlays (not full video)
✅ Skeleton screens while loading — never blank + spinner
✅ Prefetch next screen assets during current screen idle time
```

### 1.1 Product Principles (Design Must Reflect)

| Principle | Design Expression |
|---|---|
| Your learning builds your character | Character always visible; rewards change appearance |
| Look different. Play equal. | Rich cosmetics in social; clean equal UI in compete/exam |
| Your weakness becomes your next quest | Quest cards, vault visuals — never red "weak topic" lists |
| The syllabus becomes the game world | World map, not topic spreadsheet |
| When it's exam time, the game disappears | Exam Mode = distinct visual mode, zero game chrome |

### 1.2 Visual Grammar Shift

| OLD (Reject) | NEW (Adopt) |
|---|---|
| Dashboard | World |
| Cards & lists | Exploration |
| Stats grid | Character + Journey |
| Quiz | Quest / Battle |
| Weak topics | Skills to Level Up |
| Shop | My Locker |
| Profile stats | Player Card + My World |
| Leaderboard row | Podium + coin count |

### 1.3 UX Test (Every Screen)
1. What can I do?
2. What can I unlock?
3. Why should I continue?
4. What did I achieve?

If it looks like a generic ed-tech dashboard → **redesign it.**

---

## 2. Visual Direction

### 2.1 Target Aesthetic
**PREMIUM MOBILE ADVENTURE GAME × FINTECH POLISH × EDUCATIONAL CLARITY**

- Cinematic environments with layered depth
- Character presence on key screens
- Glowing level nodes on world map
- Skill tree with game-node visuals
- Subtle particles and gradient lighting
- Gold reward moments
- Blue / purple / cyan brand world anchored by WonderRank blue

### 2.2 Color System

**Foundation (from v1 — kept as anchor):**

| Token | Hex | Role |
|---|---|---|
| **Brand Blue** | `#1B4DFF` | Primary anchor, CTAs, brand |
| **Brand Blue Dark** | `#0F2E99` | Depth, pressed states |
| **Success Green** | `#00C896` | Correct, mastery gain |
| **Reward Gold** | `#FFB020` | Coins, treasure, rewards |
| **Error Soft** | `#FF4757` | Wrong answer (gentle, not aggressive) |

**Game World Accents (use intentionally — not everywhere):**

| Token | Hex | Role |
|---|---|---|
| **World Purple** | `#7C3AED` | World map, magic, vaults |
| **World Cyan** | `#06B6D4` | Exploration, paths, secrets |
| **Boss Crimson** | `#DC2626` | Boss battles only |
| **Treasure Amber** | `#F59E0B` | Chests, keys, vaults |
| **Combo Fire** | `#FF6B35` | Combo streak, ON FIRE |
| **Night Sky** | `#0F1117` | Game mode backgrounds |
| **Surface Light** | `#F5F7FA` | Practice, Exam Mode bg |
| **Surface Card** | `#FFFFFF` | Cards in calm modes |

**Rarity Colors:**

| Rarity | Color |
|---|---|
| Common | `#9CA3AF` |
| Uncommon | `#22C55E` |
| Rare | `#3B82F6` |
| Epic | `#A855F7` |
| Legendary | `#F59E0B` + glow |

### 2.3 Typography

| Role | Font | Size | Weight | Use |
|---|---|---|---|---|
| Display | Inter / Poppins | 28–32sp | Bold | World titles, boss names |
| H1 | Inter | 24sp | SemiBold | Screen titles |
| H2 | Inter | 20sp | SemiBold | Section headers |
| H3 | Inter | 18sp | Medium | Quest titles |
| Body | Inter | 16sp | Regular | Questions, descriptions |
| Caption | Inter | 12–14sp | Regular | Hints, metadata |
| Game HUD | Inter | 14sp | SemiBold | Coins, combo, timer |
| Button | Inter | 16sp | SemiBold | CTAs |

### 2.4 Spacing, Radius, Elevation
- **Grid:** 8pt (4 / 8 / 16 / 24 / 32 / 48)
- **Radius:** sm 8 · md 12 · lg 16 · xl 24 · full pill
- **Elevation:** subtle in calm modes; stronger glow in game modes
- **Touch targets:** minimum 44×44 dp

---

## 3. Visual Modes

Each major context has a **distinct visual mode**. Contrast is intentional.

| Context | Energy | Background | Key Elements |
|---|---|---|---|
| **Home** | Adventure hub | Gradient sky + world peek | Character, quest, quick play |
| **World Map** | Exploration | Cinematic landscape | Glowing nodes, paths, bosses |
| **Practice** | Calm + focused | Light surface | Clean lists, minimal animation |
| **Game Modes** | High energy | Dark / cinematic | Timer, combo, HUD, particles |
| **Boss** | Dramatic | Dark + crimson accents | Boss HP bar, attack animations |
| **Treasure** | Mysterious | Purple/amber dark | Keys, chests, vault doors |
| **Compete** | Competitive clean | Brand blue + dark strip | Coin leaderboard, podium |
| **Exam Mode** | Serious + minimal | White/light gray | No character, no coins, no combo |
| **Profile** | Character showcase | Soft gradient | Player card, collection |
| **My World** | Personal + magical | Layered environment | Buildings, roam, ambient motion |
| **Arena** | Focused competitive | Dark arena frame | Lobby, player slots, ready states |

---

## 4. Information Architecture

```
WonderRank
├── Auth
│   ├── Splash
│   ├── Login / OTP
│   └── Onboarding (exam → subjects → character create)
├── Main App (5 Bottom Tabs)
│   ├── Home          → Adventure hub
│   ├── Practice      → Focused study + skill tree entry
│   ├── Tests         → Exam Mode entry
│   ├── Compete       → Challenges + friend activity
│   └── Games         → World map + game modes
├── Profile Stack (avatar tap)
│   ├── Player Card
│   ├── My World
│   ├── My Skills (skill tree)
│   ├── Achievements
│   ├── My Locker
│   ├── Collection
│   ├── Bookmarks
│   ├── Challenge History
│   └── Settings
├── Shared Flows
│   ├── Question Screen (mode-aware variants)
│   ├── Quest Complete / Reward
│   ├── Exam Results
│   ├── Competition Podium
│   └── World Visit / Arena
└── Modals / Overlays
    ├── Level Detail
    ├── Treasure Reveal
    ├── NEW QUEST DISCOVERED
    ├── Build / Place (My World)
    └── Exam Instructions
```

### 4.1 Bottom Navigation — Phase 1 vs Phase 2

**Phase 1:** 5 tabs visible; Compete + Games **locked** with teaser modal.

| Tab | Phase 1 | Phase 2 |
|---|---|---|
| Home | ✅ Active | ✅ Full hub |
| Practice | ✅ Active | ✅ Active |
| Tests | ✅ Active | ✅ Active |
| Compete | 🔒 Locked teaser | ✅ Active |
| Games | 🔒 Locked teaser | ✅ Active |

**Locked tab tap → modal:**
```
🔒 UNLOCKS IN PHASE 2
Compete with friends / Explore the game world
[ GOT IT ]
```

Profile → avatar tap (all phases).

**No new tabs** for Locker, Skill Tree, My World.

---

### 4.2 Phase 1 Home Layout (Exact Sections)

Phase 1 Home has **4 sections only** — no empty Phase 2 placeholders:

```
┌─────────────────────────────────────┐
│ [Avatar] Lv.5  🪙 340  🔥 3        │  ← Player bar
│ ██████░░░░ XP                       │
├─────────────────────────────────────┤
│ ⚡ DAILY MISSION                    │  ← dailyMission (or activeQuest if mission done)
│ CRACK 10 PYQs · 6/10                │
│ [ CONTINUE ]                        │
├─────────────────────────────────────┤
│ ⚡ SKILL TO LEVEL UP                │  ← skillsToLevelUp[0] if exists
│ Probability · 42% → PROBABILITY VAULT│
├─────────────────────────────────────┤
│ QUICK START                         │
│ [ Practice ] [ Mock Test ] [ Skills ]│
└─────────────────────────────────────┘
```

No Friend Activity, Quick Play game modes, or Continue Journey until Phase 2.

---

### 4.3 Bottom Navigation Labels (Phase 2+)

| Tab | Icon | Label | Visual Mode |
|---|---|---|---|
| Home | home / compass | Home | Adventure hub |
| Practice | book-open | Practice | Calm focused |
| Tests | clipboard-check | Tests | Serious |
| Compete | swords / users | Compete | Competitive clean |
| Games | map / gamepad | Games | Exploration |

---

## 5. Screen Specifications

### 5.1 Splash
- Cinematic WonderRank logo reveal over dark blue → purple gradient
- Subtle particle drift
- Tagline: *"Your prep. Your world."*
- Max 2s until auth resolves

### 5.2 Login
- Top: atmospheric illustration (character silhouette + world horizon — NOT stock student clipart)
- Phone +91 input, OTP, Google Sign-In
- Minimal, clean — no game elements yet

### 5.3 Onboarding

**Step 1 — Target Exam**
- Chip grid: IBPS PO, IBPS Clerk, SBI PO, SBI Clerk, RBI Grade B, Other
- Progress: world path dots (1/3)

**Step 2 — Subject Focus**
- Multi-select: Maths, English, Reasoning
- Copy: *"We'll map your journey through these worlds."*

**Step 3 — Create Your Character**
- Split view: character preview (live) + customization panels
- Face → Hair → Starter outfit
- Display name input
- CTA: **"Enter Your World"** (not "Let's Go")
- Character creation is the onboarding climax — make it feel special

---

### 5.4 Home — Adventure Hub

**NOT:** header → cards → stats → cards → lists.

**Layout (scrollable, top → bottom):**

```
┌─────────────────────────────────────┐
│ [Avatar]  Lv.12  🪙 1,240  🔥 7     │  ← Player bar (character mini + currencies)
│ ████████░░░░ XP to Lv.13            │
├─────────────────────────────────────┤
│                                     │
│   [Character standing in scene]     │  ← Character presence (small environment peek)
│                                     │
├─────────────────────────────────────┤
│ ⚡ CURRENT QUEST                    │
│ CRACK 10 PYQs · 7 min               │
│ ██████░░░░ 6/10                     │
│ Reward: +100 🪙 +120 XP            │
│         [ CONTINUE ]                │
├─────────────────────────────────────┤
│ 🗺️ CONTINUE JOURNEY                │
│ Quant City · Level 4                │
│ Next: Boss Gate                     │
│         [ GO TO MAP ]                 │
├─────────────────────────────────────┤
│ ⚡ QUICK PLAY                        │
│ [Speed] [Survival] [Treasure] [Boss]│
├─────────────────────────────────────┤
│ 👥 FRIEND ACTIVITY                  │
│ Aman challenged you · 2m ago  [→]  │
│ Priya visited your world · 1h  [→]  │
├─────────────────────────────────────┤
│ 🔓 NEXT UNLOCK                      │
│ Flame Aura · 7-day streak · 2 days  │
└─────────────────────────────────────┘
```

**First question answered:** *"WHAT CAN I PLAY RIGHT NOW?"*

Tap character → Profile. Tap journey → World Map. Tap friend row → Compete / World.

---

### 5.5 Daily Mission / Quest Flow

**Entry:** Current Quest card on Home (or notification).

**Active Quest Screen:**
- Quest title banner (e.g., "CRACK 10 PYQs")
- Progress bar, reward preview
- Launches Question Screen (game HUD variant)

**Completion — MISSION COMPLETE overlay:**
```
✓ MISSION COMPLETE
+100 🪙  +120 XP
🔥 Streak: 8 days
[ coins fly to counter animation ]
[ CONTINUE ]
```

If weakness detected post-mission → **NEW QUEST DISCOVERED** modal:
```
⚡ NEW QUEST DISCOVERED
PROBABILITY VAULT
Complete 5 targeted questions
Reward: +50 🪙 +100 XP
[ START QUEST ]  [ LATER ]
```

---

### 5.6 Practice — Calm + Focused

Visual mode: light background, minimal animation, no combo pressure.

```
┌─────────────────────────────────────┐
│ Practice          [Skill Tree →]    │
│ Maths · English · Reasoning  (tabs) │
├─────────────────────────────────────┤
│ Filters: [Topic ▼] [Year ▼] [Diff]  │
├─────────────────────────────────────┤
│ 📊 Data Interpretation    45 Q  72% │
│ 🔢 Number Series          32 Q  65% │
│ 📐 Simplification         28 Q  81% │
│ ...                                 │
├─────────────────────────────────────┤
│ 💡 Recommended: RATIO QUEST         │  ← from analytics
└─────────────────────────────────────┘
```

Tap topic → Question Screen (**practice variant**: no combo HUD, gentle coin toast on correct).

---

### 5.7 Skill Tree

Full-screen game visual — NOT a bar chart.

```
┌─────────────────────────────────────┐
│ ← QUANT SKILL TREE                  │
├─────────────────────────────────────┤
│         [Number Series]  ● 81%      │
│              │                      │
│    [Percentage]●───[Ratio]●         │
│         42%⚡      │    67%          │
│              [Profit & Loss]        │
│                   ● 55%             │
│              │                      │
│         [Data Interpretation]       │
│              ● 72%                  │
│         ┌────┴────┐                 │
│    [Tables]  [Charts]  [Caselets]   │
└─────────────────────────────────────┘
```

- Nodes: glowing orbs connected by paths
- Low mastery (<50%): soft pulse + ⚡ "Skill to Level Up" badge
- Tap node → bottom sheet: mastery stats, [Practice] [Start Quest]
- Mastery fill animates on return from session

Accessible from: Practice header, Profile → My Skills.

---

### 5.8 Question Screen — Mode-Aware Universal Component

One component, **visual variants** by mode:

| Mode | HUD Elements |
|---|---|
| Practice | Q counter, bookmark, gentle coin toast |
| Daily Mission / Quest | Q counter, 🪙, combo, XP preview |
| Game modes | Timer, combo, shields/HP, score |
| Compete / Arena | Q counter, 🪙 live, mini leaderboard strip |
| Exam Mode | Q counter, timer ONLY — nothing else |

**Game / Quest variant layout:**
```
┌─────────────────────────────────────┐
│ ←     Q 7/10     🔥 x5    🪙 +10   │
│ ████████░░░░░░░░                    │
├─────────────────────────────────────┤
│                                     │
│  Question text (scrollable)         │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ A. Option                    │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ B. Option                    │   │
│  └─────────────────────────────┘   │
│  ...                                │
├─────────────────────────────────────┤
│  [Bookmark]              [Submit]   │
└─────────────────────────────────────┘
```

**Correct feedback:**
```
✓ CORRECT
+10 🪙  +15 XP
[ coin flies to top counter ]
[ combo pulse if applicable ]
→ Next
```

**Wrong feedback (never shame):**
```
Let's learn this one.
[ explanation expanded ]
[ optional: "New quest available" pill if weakness ]
→ Next
```

**Exam Mode variant:** white bg, black text, no coin/combo/character. Timer top-right. Options only.

---

### 5.9 Tests → Exam Mode

**Tests tab visual mode:** serious, clean.

```
┌─────────────────────────────────────┐
│ Tests                               │
│                                     │
│ FULL MOCK TESTS                     │
│ ┌─────────────────────────────────┐ │
│ │ IBPS PO Mock #1                 │ │
│ │ 100 Q · 60 min · -0.25 neg     │ │
│ │ Last: 62/100                    │ │
│ │ [ START EXAM ]                  │ │
│ └─────────────────────────────────┘ │
│                                     │
│ SECTIONAL TESTS                     │
│ [Maths] [English] [Reasoning]       │
└─────────────────────────────────────┘
```

**Pre-Exam Instructions (modal):**
- Dark text on white, formal tone
- Marking scheme, timer rules, no game language
- CTA: **START EXAM** (not "Begin Quest")

**During exam:** Exam Mode question screen — zero game chrome.

**Post-Exam Results:**
```
┌─────────────────────────────────────┐
│         EXAM COMPLETE               │
│                                     │
│           62 / 100                  │
│         ─────────────               │
│  Maths      ████████░░  28/35       │
│  English    ██████░░░░  18/30       │
│  Reasoning  ███████░░░  16/35       │
│                                     │
│  [ REVIEW ANSWERS ]                 │
│  [ RETURN TO WORLD ]                │
└─────────────────────────────────────┘
```

Return to World → mastery updates → quest suggestion toast.

---

### 5.10 World Map (Games Tab Primary View)

Cinematic scrollable map — vertical or horizontal path through worlds.

```
┌─────────────────────────────────────┐
│ WORLD MAP                    🪙 XP  │
├─────────────────────────────────────┤
│  ═══ WORLD 2: QUANT CITY ═══       │
│                                     │
│    ★───●───●───👑───●───🔒         │
│   L1  L2  L3  BOSS  L4  L5        │
│                                     │
│  ═══ WORLD 3: REASONING ROAD ═══   │
│    🔒 (Unlock at Lv.8)              │
│                                     │
│  [Treasure node: 💎 glowing]        │
└─────────────────────────────────────┘
```

**Node states:**
| State | Visual |
|---|---|
| Completed | Green check, dim glow |
| Current | Pulsing primary glow |
| Locked | Gray + lock icon |
| Boss | Larger crimson node, skull/trophy icon |
| Treasure | Amber glow, chest icon |
| Secret (Post-Launch) | Hidden until discovered |

**Level Detail (bottom sheet):**
- Level name, type, rewards preview
- [ PLAY ] button

---

### 5.11 Game Mode Screens

**Speed Run:** dark bg, large countdown timer, combo prominent, rapid feedback.

**Survival:** 3 shield icons top-right. Wrong → shield breaks (crack animation). Zero shields → "Session Complete" (NOT "Game Over" / "You Failed").

**Boss Battle:**
```
┌─────────────────────────────────────┐
│  QUANT BOSS          HP ████░░ 60%  │
│  [Boss character illustration]      │
├─────────────────────────────────────┤
│  Question...                        │
│  Correct → HP bar decreases + hit FX │
│  Wrong → boss attack animation      │
├─────────────────────────────────────┤
│  🔥 x3    🪙 240                    │
└─────────────────────────────────────┘
```

**Victory:** dramatic reveal, major coin/XP burst, possible gear unlock.

**Treasure Hunt:** mysterious purple/amber palette, key-found toast, path choice UI, vault door animation.

---

### 5.12 Compete

Visual mode: competitive but clean. **LOOK DIFFERENT. PLAY EQUAL.** badge visible.

**Create Challenge:**
- Subject, count, time, difficulty
- Share link / invite friends

**Lobby:**
```
┌─────────────────────────────────────┐
│  CHALLENGE #AB12                    │
│  Maths · 10 Q · 5 min               │
│  LOOK DIFFERENT. PLAY EQUAL.        │
│                                     │
│  🧑 You ✓ Ready                     │
│  🧑 Amit ✓ Ready                    │
│  🧑 Priya ⏳ Waiting                 │
│                                     │
│  [ START ]                          │
└─────────────────────────────────────┘
```

**During match:** coin leaderboard strip (live), same question HUD.

**Results Podium:**
```
        🥇 Rahul — 90 🪙
   🥈 Amit — 80 🪙    🥉 Priya — 70 🪙
   
   [ REMATCH ]  [ SHARE ]
```

Characters shown with full cosmetics on podium — but coin count is the only score.

---

### 5.13 Profile — Player Card

NOT a stats dashboard.

```
┌─────────────────────────────────────┐
│                                     │
│      [Full character render]        │
│      Rahul · Level 18               │
│      🔥 12 streak  🪙 8,420        │
│      [Flame Aura effect active]     │
│                                     │
├─────────────────────────────────────┤
│ [ MY WORLD ]  [ MY LOCKER ]         │
├─────────────────────────────────────┤
│ MY SKILLS              [Open →]    │
│ ⚡ 2 skills to level up              │
├─────────────────────────────────────┤
│ ACHIEVEMENTS           18/40       │
│ [badge row scroll]                  │
├─────────────────────────────────────┤
│ PERSONAL RECORDS                    │
│ Best combo: x12 · Speed Run: 14     │
│ Questions solved: 2,450             │
├─────────────────────────────────────┤
│ Bookmarks · Challenge History       │
│ Settings                            │
└─────────────────────────────────────┘
```

**Skills to Level Up** (replaces Weak Topics):
```
⚡ SKILLS TO LEVEL UP
Probability · 42%  → [ PROBABILITY VAULT ]
Ratio · 51%        → [ Practice ]
```

---

### 5.14 My Locker

**NOT a shop.** Header: **MY LOCKER — Customize · Collect · Equip**

```
┌─────────────────────────────────────┐
│ MY LOCKER                  🪙 1,240 │
│ [Hair][Outfits][Armor][Acc][FX][Frame]│
├─────────────────────────────────────┤
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐       │
│ │ ✓  │ │ 🔒│ │ 50 │ │ ★  │       │
│ │equip│ │Lv5│ │ 🪙 │ │owned│       │
│ └────┘ └────┘ └────┘ └────┘       │
├─────────────────────────────────────┤
│ [Character preview — live equip]    │
└─────────────────────────────────────┘
```

- Owned items: tap to equip
- Locked: show unlock condition (achievement or level — NOT "buy with real money")
- Purchasable with coins: show price; confirm spend
- Rarity border glow on item card

---

### 5.15 My World

Visual mode: **personal, magical, premium, social, discoverable.**

**Own World View:**
```
┌─────────────────────────────────────┐
│ MY WORLD          🪙 1,240 [Build +]│
├─────────────────────────────────────┤
│                                     │
│   [Interactive environment view]    │
│   Character standing on land        │
│   Buildings, garden, trophies       │
│   Ambient particles / subtle motion │
│                                     │
├─────────────────────────────────────┤
│ [ INVITE ] [ SHOWCASE ] [ SETTINGS ]│
└─────────────────────────────────────┘
```

**Build Mode (overlay):**
- Catalog bottom sheet: buildings, decorations, paths
- Drag / tap to place, rotate, confirm
- Coin cost shown before placement
- Cannot place if insufficient coins — show "Keep playing to earn more" (not "Buy coins")

**Land expansion:** visual boundary grows with player level; new areas glow "unlockable."

**Trophy placement:** earned trophies appear in inventory → place in world.

---

### 5.16 Visiting Another Player's World

**Entry transition (critical moment):**
```
[ Full-screen fade ]
"Entering Rahul's World..."
[ Environment reveal — camera pan down ]
```

**Visitor view:**
```
┌─────────────────────────────────────┐
│ RAHUL'S WORLD                       │
│ Rahul · Lv 18 · 🔥 12 · 🏆 18      │
├─────────────────────────────────────┤
│                                     │
│  [Spatial environment — roamable]   │
│  Other visitors shown as avatars    │
│                                     │
├─────────────────────────────────────┤
│ 🧑 Rahul  🧑 You  🧑 Amit           │  ← presence
├─────────────────────────────────────┤
│ [ EXPLORE ] [ CHAT ] [ ARENA ]      │
└─────────────────────────────────────┘
```

**Tap object:**
- Trophy → achievement detail + learning connection
- Building → what unlocked it
- Arena → enter or "🔒 LOCKED"

**World Chat (overlay, bottom):**
- Lightweight game chat bubbles
- Emoji + quick reactions
- NOT corporate messaging UI

---

### 5.17 Arena

**Lobby (inside someone's world):**
```
┌─────────────────────────────────────┐
│        RAHUL'S ARENA ⚔️              │
│        Maths · 10 Q · 5 min         │
│                                     │
│  PLAYERS                            │
│  🧑 Rahul    ✓ Ready               │
│  🧑 Amit     ✓ Ready               │
│  🧑 Priya    ✓ Ready               │
│  🧑 You      [ READY ]              │
│                                     │
│  LOOK DIFFERENT. PLAY EQUAL.        │
│                                     │
│  [ START ]  (owner only)            │
└─────────────────────────────────────┘
```

Locked arena: explore world freely; arena area shows 🔒 + owner message.

Transition to game → existing game mode engine (Speed Run, etc.) with compete HUD.

Post-game → results podium → **BACK TO WORLD** (not kicked to home).

---

## 6. Component Library

### 6.1 Core Components

| Component | Variants |
|---|---|
| **Button** | Primary, Secondary, Ghost, Gold (reward), Danger, Disabled |
| **PlayerBar** | Character mini, level, XP bar, coins, streak |
| **QuestCard** | Active, Complete, Discovered |
| **QuestionCard** | Practice, Game, Exam, Compete |
| **OptionButton** | Default, Selected, Correct, Wrong, Revealed |
| **CoinCounter** | Animated fly-to on earn |
| **ComboIndicator** | x2–x10, ON FIRE state |
| **XPBar** | Standard, level-up flash |
| **SkillNode** | Locked, In-progress, Mastered, NeedsWork |
| **WorldNode** | Level, Boss, Treasure, Secret, Locked |
| **BossHPBar** | Decrease animation, phases |
| **ShieldIndicator** | 3/2/1/0 for Survival |
| **PodiumCard** | 1st/2nd/3rd with coin count |
| **CharacterRenderer** | Layered: face, hair, outfit, armor, accessories, effects |
| **BuildingTile** | Placeable, preview, locked |
| **ChatBubble** | World, Private, System |
| **PresenceAvatar** | Online in world, equipped cosmetics |
| **RewardBurst** | Coins, XP, cosmetic reveal |
| **LockerItem** | Owned, Equipped, Locked, Purchasable |
| **TreasureChest** | Closed, Opening, Open |
| **ExamScoreCard** | Section bars, no game elements |

### 6.2 Empty States

| Context | Copy | Visual |
|---|---|---|
| No friends | "Prep is better together" | Two characters illustration |
| No quests | "Your next quest appears as you play" | Map path illustration |
| Empty world | "Your land awaits — start building" | Starter plot |
| No bookmarks | "Bookmark questions during practice" | Book icon |
| Locked world | "Reach Level 8 to enter Reasoning Road" | Fogged map |

Never guilt-based empty states.

---

## 7. Motion & Animation

**Library:** `react-native-reanimated` + `lottie-react-native`

**Rules:** Short, skippable, performant, never block question interaction. Respect `reduce motion`.

| Moment | Animation | Duration |
|---|---|---|
| Character entrance (Home) | Slide up + idle bob | 400ms |
| World map scroll | Parallax layers | Continuous |
| Level unlock | Node glow burst + path illuminate | 600ms |
| Correct answer | Scale pulse + green flash | 200ms |
| Coin earn | Fly from answer → counter | 400ms |
| Combo milestone | Pulse + fire effect | 300ms |
| XP gain | Count-up + bar fill | 500ms |
| Quest complete | Banner slide + reward burst | 800ms |
| NEW QUEST DISCOVERED | Modal scale-in + lightning | 500ms |
| Treasure chest | Shake → open → glow reveal | 1.2s |
| Boss hit | Screen shake + HP decrease | 300ms |
| Boss victory | Dramatic zoom + reward explosion | 1.5s |
| Level up | Full-screen flash + new level badge | 1s |
| Badge reveal | Flip card | 600ms |
| World entry | Fade + environment pan | 1s |
| Building place | Drop + dust particles | 400ms |
| Wrong answer | Gentle shake (no harsh red flash) | 250ms |
| Exam submit | Calm fade to results (no confetti) | 400ms |
| Podium | Staggered rank reveal | 1s |

**Skip:** tap anywhere during non-critical animations. Critical = exam submit confirm.

---

## 8. Sound & Haptics

Optional but strongly recommended. **Everything muteable** in Settings.

| Event | Sound | Haptic |
|---|---|---|
| Correct | Soft positive chime | Light impact |
| Combo rise | Rising tone per tier | Medium at x5+ |
| Wrong | Neutral low tone | None |
| Coin collect | Coin clink | Light |
| Chest open | Reward fanfare | Medium |
| Boss hit | Impact thud | Heavy |
| Boss victory | Victory fanfare | Success pattern |
| Level up | Stronger reward | Success pattern |
| Quest complete | Achievement chime | Medium |
| World enter | Ambient whoosh | Light |
| Exam timer warning | Subtle tick (last 5 min) | None |

---

## 9. Accessibility

- Touch targets ≥ 44×44 dp
- Contrast ≥ 4.5:1 (≥ 7:1 in Exam Mode)
- Screen reader labels on all interactive elements
- Correct/wrong never by color alone (icons + text)
- Font scaling up to 1.3× without layout break
- Reduced motion: disable particles, confetti, parallax, coin fly
- Exam Mode: maximum readability, zero distraction
- Chat: report/block always reachable

---

## 10. UX Copy Guidelines

| Context | Tone | Example |
|---|---|---|
| Quest ready | Inviting | "Your Daily Quest is ready ⚡" |
| Correct | Encouraging | "✓ Correct · +10 🪙" |
| Wrong | Educational, never shame | "Let's learn this one." |
| Weakness | Opportunity | "NEW QUEST: PROBABILITY VAULT" |
| Streak | Positive | "🔥 8 days strong" |
| Streak break | Fresh start | "Start a new streak today" |
| Survival end | Neutral | "Session complete — 12 correct" |
| Challenge | Fair | "LOOK DIFFERENT. PLAY EQUAL." |
| Exam | Serious | "100 Questions · 60 Minutes · -0.25 Negative" |
| World invite | Social | "Rahul invited you to his world 🌆" |
| Build | Earned pride | "You earned this." |
| Insufficient coins | Motivation | "Keep playing to earn more 🪙" |

**Never use:** guilt, shame, "game over", "you failed", "worst", "falling behind".

---

## 11. Key User Journeys

### Journey 1: Wrong Answer → Quest → Mastery
```
Question wrong → gentle explanation
→ "NEW QUEST DISCOVERED: PROBABILITY VAULT"
→ 5 targeted Qs → mastery 42%→61%
→ skill node glows → +50 🪙 → optional cosmetic
→ Home shows updated quest progress
```

### Journey 2: Daily Mission → Build
```
Home → Current Quest → 10 PYQs with combo
→ MISSION COMPLETE (+100 🪙)
→ My World → build fountain (80 🪙)
→ Invite friend → friend reacts 🔥
```

### Journey 3: Exam Mode Credibility
```
Tests → IBPS PO Mock → START EXAM
→ 100 Q, zero game UI → Submit
→ Scorecard → Review → RETURN TO WORLD
→ "Ratio accuracy dropped" → RATIO QUEST offered
```

### Journey 4: Fair Arena
```
Visit Rahul's World → Roam → Chat
→ Arena OPEN → 4 players Ready → Speed Run
→ Same questions → coin podium → Rematch
→ Back to world exploration
```

### Journey 5: Full Loop
```
Learn → Earn → Customize character → Build world
→ Friend competes fairly → Win → Unlock gear
→ Exam Mode → Mastery update → New world unlock
→ ONE MORE ROUND
```

---

## 12. Navigation Patterns

| Pattern | Usage |
|---|---|
| Bottom tabs (5) | Home, Practice, Tests, Compete, Games |
| Stack | Within tabs, auth, profile |
| Modal | Quest discovered, exam instructions, level detail |
| Bottom sheet | Skill node detail, build catalog, filters, locker item |
| Full-screen overlay | Mission complete, boss victory, reward burst |
| World roam | Pan/drag navigation within My World |

**Back behavior:**
- In-progress exam → confirm exit warning
- In-progress game → confirm with progress loss note
- World visit → back returns to own world or previous screen

---

## 13. Play Store Assets

| Asset | Spec |
|---|---|
| App icon | 512×512 — character + WonderRank blue |
| Feature graphic | 1024×500 — world map + character |
| Screenshots (min 6) | See below |

**Screenshot scenes:**
1. Home adventure hub with character + current quest
2. World map with glowing nodes + boss
3. Question screen with combo + coins (game mode)
4. Exam Mode — serious minimal UI (credibility)
5. Skill tree visual
6. My World with buildings + friend visit
7. Competition podium with coin counts
8. Character + Locker customization

**Short description (≤80 chars):**
*"Banking exam prep that builds your world. PYQs. Quests. Fair play."*

---

## 14. Design Deliverables Checklist

- [ ] Figma: all screens in all visual modes (390×844)
- [ ] Component library with mode variants
- [ ] Character layer system (modular SVG/layers)
- [ ] World map illustrations (8 worlds, expandable)
- [ ] My World environment assets (buildings, decorations — modular)
- [ ] Skill tree node components
- [ ] Boss character designs (per subject)
- [ ] Treasure/vault visual set
- [ ] Exam Mode separate minimal theme
- [ ] Lottie: coin fly, chest open, level up, quest discovered, boss hit
- [ ] Sound effect list + haptic map
- [ ] App icon + adaptive icon layers
- [ ] Play Store screenshots (6–8)
- [ ] Interactive prototype: Home → Quest → Reward → World build flow
- [ ] Accessibility audit pass

---

## 15. Anti-Patterns (Design Rejection List)

| Reject | Why |
|---|---|
| Dashboard-style Home | Violates adventure hub principle |
| "Shop" for cosmetics | Use My Locker |
| "Weak Topics" list | Use Skills to Level Up + quests |
| Game UI in Exam Mode | Violates exam credibility |
| Coin HUD in Exam Mode | Violates exam credibility |
| "Game Over" copy | Shame — use "Session Complete" |
| Real-money coin packs | Pay-to-win perception |
| Loot box UI | Gambling association |
| Global chat feed | Safety risk |
| Identical player worlds | No creative identity |
| Cosmetic stats in compete | Violates fairness |
| Energy bar blocking study | Violates learning first |
| Guilt notifications | Violates copy guidelines |

---

*End of UI/UX Design Document*
