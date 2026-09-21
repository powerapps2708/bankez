# WonderRank — Gaming Architecture

| Field | Value |
|---|---|
| **Version** | 2.0 |
| **Status** | Canonical — gaming layer direction (Sep 2026 update) |
| **Related** | [ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md) · [PRD.md](./PRD.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [PHASE-PLAN.md](./PHASE-PLAN.md) · [MY_WORLD_GAME.md](./MY_WORLD_GAME.md) |
| **Last Updated** | September 9, 2026 |

---

## 0. Sep 2026 clarification (read this first)

**WonderRank is one product with two major parts:**

1. **Learning** — quizzes, mocks, practice (React Native + API).
2. **Adventure** — spend WonderRank coins to unlock and play **up to 7 islands** in 3D.

**Adventure 3D runtime = PlayCanvas**, embedded inside WonderRank (WebView / iframe), using the **same WonderRank account and coin balance**.

| Concern | Document |
|---|---|
| Adventure islands, unlock, PlayCanvas bridge, Bellwater | **[ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md)** ← **canonical** |
| Older Unity-as-island-runtime plans | **Superseded** for Adventure; see archival note in §6 |

**Do not** treat PlayCanvas Bellwater as a standalone game.  
**Do not** create a second auth or coin economy inside PlayCanvas.

Flow:

```
WonderRank → Adventure → Island Map → Unlock with WonderRank Coins → Enter 3D Island (PlayCanvas)
```

First build priority: **Bellwater Island** must look and walk like a real adventure game. Systems (detective, combat, claim, decorate) come after that.

---

## 1. Purpose

This document records WonderRank gaming direction:

- The **education / app layer** stays in **React Native + Expo**.
- The **Adventure island layer** uses **PlayCanvas** as the 3D visual/gameplay runtime, **inside WonderRank**.
- Existing educational functionality, economy rules, and backend contracts **must not be removed**.

For Adventure-specific integration, prefer [ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md).

---

## 2. Core principle (unchanged)

```
LEARN → EARN → CREATE → EXPLORE → SOCIALIZE → COMPETE → ACHIEVE → BUILD MORE
```

Banking exam preparation remains the foundation. Adventure islands are the **rewarded 3D destination for earned coins** — not a replacement for study content, and not a separate product.

---

## 3. Two-layer product architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1 — EDUCATION + SHELL (React Native + Expo)              │
│  Auth · Onboarding · Home · Practice · Tests · Exam Mode        │
│  Profile · Analytics · Economy UI · Adventure Island Map        │
│  Island host chrome (exit, objective, coins) · Settings         │
└────────────────────────────┬────────────────────────────────────┘
                             │ REST (authoritative) + short adventure session
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  BACKEND (Node.js + PostgreSQL + Redis)                         │
│  Users · Coins · XP · Inventory · Adventure unlocks/progress    │
│  Quests · Friends · (optional later) Arena                      │
└────────────────────────────┬────────────────────────────────────┘
                             │ Bootstrap + validated events
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 2 — ADVENTURE 3D (PlayCanvas — embedded)                 │
│  Islands (Bellwater first) · TP character · Camera · World      │
│  Interactions · Story presentation · No independent economy     │
└─────────────────────────────────────────────────────────────────┘
```

### 3.1 What React Native owns

| Area | Rationale |
|---|---|
| Authentication & onboarding | Native forms, OTP, deep links |
| All question / test / exam flows | Fast iteration, accessibility, exam credibility |
| Economy & progression UI | Coins, XP, missions, skill tree |
| **Adventure island map & unlock UX** | Spend WonderRank coins; show permanent unlocks |
| **Island host chrome** | Exit, objective line, coin chip — user never “left WonderRank” |
| Navigation shell | Tabs, modals, settings |
| Launching PlayCanvas | WebView / iframe embed with session bootstrap |

### 3.2 What PlayCanvas owns (Adventure)

| Area | Rationale |
|---|---|
| Third-person character & camera | Adventure feel |
| Island environments (Bellwater…) | Beautiful explorable 3D |
| In-world interaction presentation | Doors, clues, NPCs, puzzles, combat FX |
| Island-local gameplay presentation | Durable progress mirrored via API |

### 3.3 What must NEVER be client-trusted

| Data | Authority |
|---|---|
| Coins earned / spent | Server only |
| XP & level progression | Server only |
| Island unlock / ownership | Server only |
| Inventory & rewards | Server only |
| Question sets | Server only |

PlayCanvas may **display** and **request** actions; the API **validates** all economy outcomes.

---

## 4. Current → target (Adventure-focused)

| Area | Current (codebase today) | Target | Action |
|---|---|---|---|
| **Mobile shell** | RN + Expo | Same | **Keep** |
| **Study / exam** | Intact | Same | **Keep — do not break** |
| **Economy** | Server `economy.engine` | Same + adventure unlock spends | **Extend** |
| **Adventure entry** | Godot WebView rainy island; local Godot wallet | PlayCanvas embed + WonderRank unlock API | **Replace Godot path** |
| **Island unlock** | Feature flags / local save | Permanent unlock rows on API | **New** |
| **MY WORLD (R3F)** | Prototype | Separate from Adventure islands | **Do not block Bellwater** |
| **Unity island runtime** | Removed on this machine | Not used for Adventure | **Superseded** |

---

## 5. How the user never feels they left WonderRank

1. They tap **Adventure** inside WonderRank tabs.  
2. Island map shows **their WonderRank coin balance**.  
3. Unlock spends **WonderRank coins** via API (permanent).  
4. Enter opens a **full-screen WonderRank host** with Exit + objective + optional coin chip.  
5. PlayCanvas fills the canvas only — no second login, no PlayCanvas branding as the product.  
6. Exit returns to the **same Island Map**.

Detail: [ADVENTURE-ARCHITECTURE.md §2–4](./ADVENTURE-ARCHITECTURE.md).

---

## 6. Archival note (Unity / older MY WORLD strategy)

v1.0 of this file described **Unity** as the long-term engine for MY WORLD / arenas. That plan is **paused / superseded for Adventure islands**.

- **7-island Adventure + Bellwater** → [ADVENTURE-ARCHITECTURE.md](./ADVENTURE-ARCHITECTURE.md) only.  
- **My World building placement** → existing R3F / `my-world` API until a separate decision.  
- Files named `UNITY-*.md` are **archival** unless explicitly revived.

---

## 7. Anti-patterns (Adventure)

| Do not | Why |
|---|---|
| Separate PlayCanvas login | Breaks WonderRank as product |
| PlayCanvas-only coins | Double economy / exploits |
| Shipping Bellwater as cube greybox | Fails the “real game” bar |
| Building all 7 islands before Bellwater walks well | Dilutes quality |
| Touching quiz / exam / `sessionStore` for Adventure | Scope contract |

---

## 8. Next engineering step

After this architecture is accepted:

1. Scaffold `apps/playcanvas-adventure` (ESM) + WonderRank bridge stub  
2. Temporary capsule character (**labeled temporary**) + third-person camera  
3. Import **one coherent** GLB environment pack  
4. Build Bellwater valley beauty pass  
5. Wire RN Adventure map + unlock API  

Do **not** start detective / combat / claim / decorate systems before the walkable beautiful world.
