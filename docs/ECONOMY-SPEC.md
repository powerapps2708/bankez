# Economy Specification
## WonderRank — Coins, XP, Combo, Levels, Streak

| Version | 1.0 |
|---|---|
| Status | Canonical — implement exactly as specified |
| Related | [QUEST-RULES.md](./QUEST-RULES.md), [ARCHITECTURE.md](./ARCHITECTURE.md) |

---

## 1. Source of Truth

| Layer | Role |
|---|---|
| **Server** | Authoritative for all coin/XP awards and spends |
| **Client engine** | Preview/display only — never commit rewards locally |
| **Admin `reward_rules` table** | Configurable values — defaults below |

---

## 2. Session Type × Economy Matrix

| Session Type | Coins | Combo HUD | Combo Bonus | XP | Character HUD |
|---|---|---|---|---|---|
| `practice` | ✅ On correct | ❌ Hidden | ❌ No | ✅ Small | ❌ Hidden |
| `mission` | ✅ On correct | ✅ Visible | ✅ Yes | ✅ Yes | ✅ Visible |
| `quest` | ✅ On correct | ✅ Visible | ✅ Yes | ✅ Yes | ✅ Visible |
| `exam` | ❌ Never | ❌ Never | ❌ Never | ❌ Never | ❌ Never |
| `game` | ✅ On correct | ✅ Visible | ✅ Yes | ✅ Yes | ✅ Visible |
| `challenge` | ✅ On correct | ✅ Visible | ✅ Yes | ✅ Yes | ✅ Visible |
| `arena` | ✅ On correct | ✅ Visible | ✅ Yes | ✅ Yes | ✅ Visible |

**Wrong answers:** Never deduct coins in any session type. Combo resets to 0 (where combo applies).

---

## 3. Coin Rewards (Defaults — Admin Overridable)

### 3.1 Per Correct Answer (by difficulty)

| Difficulty | Base Coins |
|---|---|
| easy | 5 |
| medium | 10 |
| hard | 15 |

### 3.2 Combo Multiplier (applies to base coins only)

| Consecutive Correct | Multiplier | Label | Example (medium) |
|---|---|---|---|
| 1–2 | 1.0× | — | 10 |
| 3–4 | 1.25× | x2 | 13 |
| 5–6 | 1.5× | x3 | 15 |
| 7–8 | 1.75× | x4 | 18 |
| 9 | 2.0× | x5 | 20 |
| 10+ | 2.5× | ON FIRE 🔥 | 25 |

Combo resets to 0 on wrong answer. Combo is **per session** — does not carry across sessions.

### 3.3 Completion Bonuses

| Event | Coins | XP |
|---|---|---|
| Daily Mission complete | 100 | 120 |
| Weakness quest complete | 50 | 100 |
| Practice session complete (≥10 Q) | 20 | 30 |
| Mock test complete | 0 | 100 |
| Game level complete | 40 | 60 |
| Boss victory | 150 | 200 |
| Challenge win (1st place) | 75 | 100 |
| Challenge participation | 25 | 40 |
| Review explanation (per Q, max 5/day) | 0 | 5 |

### 3.4 Coin Spend

| Action | Phase |
|---|---|
| Cosmetic purchase (Locker) | Phase 2 |
| Building placement (My World) | Phase 2 |

Spend is **server-transactional** with balance check. Insufficient coins → reject with `INSUFFICIENT_COINS`.

---

## 4. XP & Player Level

### 4.1 XP Per Correct Answer

| Difficulty | XP |
|---|---|
| easy | 8 |
| medium | 15 |
| hard | 25 |

### 4.2 Level Curve

```
xpRequiredForLevel(n) = floor(100 × n^1.4)

Level 1 → 2:  100 XP
Level 5:      ~550 XP total
Level 10:     ~1,500 XP total
Level 20:     ~4,200 XP total
Level 30:     ~7,800 XP total
```

Stored in admin config table `level_curve` — formula above as default seed.

### 4.3 What Levels Unlock

| Player Level | Unlock |
|---|---|
| 1 | Starter Station, basic cosmetics |
| 5 | Starter house (My World) |
| 8 | Reasoning Road world |
| 10 | Expanded garden |
| 15 | Personal street |
| 20 | Small neighborhood, Arena build |
| 30 | Personal district |

---

## 5. Streak Rules

| Rule | Value |
|---|---|
| **Timezone** | `Asia/Kolkata` (IST) |
| **Day boundary** | 12:00 AM IST |
| **What counts** | Daily Mission **completed** (submitted, not necessarily 100% score) |
| **Grace period** | None for MVP |
| **Miss one day** | Streak resets to 0 |
| **Streak save** | Not available (no paid streak freeze — app is free) |

### Streak Milestones (achievement triggers)

| Streak | Reward |
|---|---|
| 3 days | +50 bonus coins |
| 7 days | Flame Aura cosmetic unlock |
| 14 days | +200 bonus coins |
| 30 days | Flame Fountain building unlock (Phase 2) |

Server stores: `current_streak`, `longest_streak`, `last_mission_date` (DATE in IST).

---

## 6. Mastery Formula

Used for skill tree nodes. Full topic list: [TOPIC-TAXONOMY.md](./TOPIC-TAXONOMY.md).

```
mastery_pct = floor((correct_count / attempted_count) × 100)

attempted_count = 0 → mastery_pct = null (display "—")
Minimum attempts for weakness trigger = 5
Window = all-time (not rolling window for MVP)
```

Updated on every session submit where questions map to that topic.

---

## 7. Idempotency & Integrity

### 7.1 Submit Endpoints (Mandatory)

All submit endpoints require:
```
Header: Idempotency-Key: <uuid>  (client generates per submit action)
```

Server behavior:
1. If key seen before for same user → return cached response (200)
2. Else process and store key with 24h TTL (Redis)

### 7.2 Ledger Constraints

```sql
UNIQUE (user_id, idempotency_key) ON currency_ledger
UNIQUE (user_id, session_id, source) ON currency_ledger  -- no double award per session
```

### 7.3 Coin Balance

- `user_levels.coin_balance` = denormalized cache
- Source of truth = sum of `currency_ledger`
- Reconcile job nightly; alert if drift > 0

### 7.4 Concurrent Earn + Spend

All coin mutations in DB transaction with `SELECT ... FOR UPDATE` on user balance row.

---

## 8. Home API — Quest Fields (Clarified)

```json
GET /home
{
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
  }
}
```

- **`dailyMission`** = today's scheduled mission (one per day)
- **`activeQuest`** = top-priority non-daily quest (weakness/analytics/world); null if none
- UI "Current Quest" card shows: dailyMission if incomplete, else activeQuest

---

## 9. Error Codes (Economy)

| Code | Meaning | Client Action |
|---|---|---|
| `INSUFFICIENT_COINS` | Spend rejected | Show "Keep playing to earn more" |
| `DUPLICATE_SUBMIT` | Idempotency hit | Show cached result |
| `SESSION_EXPIRED` | Timer/submit too late | Show results if partial |
| `ECONOMY_DISABLED` | Exam session | Hide all coin UI |

---

*End of Economy Spec*
