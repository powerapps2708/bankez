# Quest Rules Specification
## WonderRank — Triggers, Limits, Lifecycle

| Version | 1.0 |
|---|---|
| Status | Canonical — implement exactly as specified |
| Related | [ECONOMY-SPEC.md](./ECONOMY-SPEC.md), [TOPIC-TAXONOMY.md](./TOPIC-TAXONOMY.md) |

---

## 1. Quest Types by Phase

| Type | Phase | Engine |
|---|---|---|
| Daily Mission | Phase 1 | `mission` module |
| Weakness Quest | Phase 1 | `quest.engine` v1 |
| Analytics Quest | Phase 2 | `quest.engine` v2 |
| Improvement Quest | Phase 2 | `quest.engine` v2 |
| World Quest | Phase 2 | tied to level progress |
| Treasure Quest | Phase 2 | treasure module |
| Boss Quest | Phase 2 | boss milestones |

---

## 2. Global Limits

| Rule | Value |
|---|---|
| Max active non-daily quests per user | **3** |
| Max weakness quests per topic (active) | **1** |
| Weakness quest cooldown (same topic) | **24 hours** after complete OR dismiss |
| Quest auto-dismiss if ignored | **7 days** (no progress) |
| Priority order (Home card) | Daily Mission → Weakness → Analytics → World |

---

## 3. Weakness Quest Trigger (Phase 1)

Evaluated **after every session submit** (practice, mission, quest, game — not exam).

```
TRIGGER weakness quest for topic T IF ALL:
  1. skill_mastery(T).attempted_count >= 5
  2. skill_mastery(T).mastery_pct < 55
  3. No active weakness quest for topic T
  4. No weakness quest for T completed in last 24h
  5. User active quests count < 3

OR immediate trigger IF:
  - Same topic wrong >= 3 times in single session (mission/quest/game)
  - AND attempted_count >= 3 for that topic
```

### Generated Quest Template

```json
{
  "type": "weakness",
  "title": "{TOPIC_NAME} VAULT",
  "description": "Complete 5 targeted questions to level up",
  "question_count": 5,
  "filters": { "topic": "{topic_slug}", "difficulty": ["easy", "medium"] },
  "rewards": { "coins": 50, "xp": 100 }
}
```

Example: topic `probability` → **PROBABILITY VAULT**

### UI Flow

1. Trigger met → create `user_quest` status `discovered`
2. Show modal: **NEW QUEST DISCOVERED**
3. User taps Start → status `in_progress`
4. Complete 5/5 → status `complete` → award rewards → update mastery

Wrong answers during weakness quest: show explanation, continue quest, **no shame copy**.

---

## 4. Analytics Quest Trigger (Phase 2)

Evaluated daily (cron) + after mock test submit.

```
TRIGGER analytics quest IF:
  - Topic accuracy dropped >= 15% vs previous 7-day average
  - AND attempted_count >= 10 in last 14 days

TRIGGER improvement quest IF:
  - Topic accuracy improved >= 20% vs previous 7-day average
  - AND mastery_pct >= 60
```

Titles: `{TOPIC} QUEST` or `{TOPIC} RUSH`

---

## 5. Daily Mission Rules

| Rule | Value |
|---|---|
| Scheduled by admin | 1 per calendar day (IST) |
| Default question count | 10 |
| Mix | Maths 4, English 3, Reasoning 3 (admin override) |
| Retries | Cannot retake same day's mission for streak (review allowed) |
| Partial complete | Not allowed — must finish all Q or abandon (no streak) |

---

## 6. Quest Lifecycle States

```
discovered → in_progress → completed
                ↓
            abandoned (user dismisses — 24h cooldown before re-trigger)
```

| State | Home UI |
|---|---|
| discovered | Badge on quest card + optional modal |
| in_progress | Current Quest card with progress |
| completed | Reward burst → archived to history (Phase 2 profile) |

---

## 7. Question Selection for Quests

1. Server selects questions from pool matching filters
2. Exclude questions answered correctly in last 48h (if pool large enough)
3. If pool < required count → relax difficulty filter
4. Never repeat same question in same quest session

---

## 8. Post-Launch Quest Features (Not MVP)

| Feature | Phase |
|---|---|
| Multi-step treasure chains | Post-Launch |
| Legendary vaults | Post-Launch |
| Quest history in profile | Phase 2 |
| Scheduled weekend events | Post-Launch |

---

*End of Quest Rules Spec*
