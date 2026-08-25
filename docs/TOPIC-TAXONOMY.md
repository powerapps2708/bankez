# Topic Taxonomy
## Bankez — Skill Tree Nodes & Question Tags

| Version | 1.0 |
|---|---|
| Status | Canonical — admin imports must use these slugs |

All questions MUST have `subject` + `topic` matching this taxonomy. Skill tree nodes use same slugs.

---

## Maths / Quant (`subject: maths`)

| Branch | Topic Name | Slug |
|---|---|---|
| **Arithmetic** | Percentages | `percentages` |
| | Ratio & Proportion | `ratio` |
| | Profit & Loss | `profit_loss` |
| | Simple & Compound Interest | `interest` |
| | Time & Work | `time_work` |
| | Time, Speed & Distance | `time_speed_distance` |
| | Averages | `averages` |
| | Mixtures & Alligations | `mixtures` |
| **Algebra** | Linear Equations | `linear_equations` |
| | Quadratic Equations | `quadratic_equations` |
| | Simplification | `simplification` |
| | Number Series | `number_series` |
| **Advanced** | Probability | `probability` |
| | Permutation & Combination | `permutation_combination` |
| **Data Interpretation** | Tables | `di_tables` |
| | Bar Charts | `di_bar` |
| | Pie Charts | `di_pie` |
| | Line Graphs | `di_line` |
| | Caselets | `di_caselets` |

---

## English (`subject: english`)

| Branch | Topic Name | Slug |
|---|---|---|
| **Reading** | Reading Comprehension | `reading_comprehension` |
| **Grammar** | Error Spotting | `error_spotting` |
| | Fill in the Blanks | `fill_blanks` |
| | Cloze Test | `cloze_test` |
| | Sentence Improvement | `sentence_improvement` |
| **Verbal** | Para Jumbles | `para_jumbles` |
| | Vocabulary | `vocabulary` |
| | Word Usage | `word_usage` |

---

## Reasoning (`subject: reasoning`)

| Branch | Topic Name | Slug |
|---|---|---|
| **Puzzles** | Seating Arrangement | `seating_arrangement` |
| | Floor Puzzles | `floor_puzzles` |
| | Box Puzzles | `box_puzzles` |
| **Logical** | Syllogism | `syllogism` |
| | Inequality | `inequality` |
| | Blood Relations | `blood_relations` |
| | Direction Sense | `direction_sense` |
| | Coding-Decoding | `coding_decoding` |
| | Order & Ranking | `order_ranking` |
| **Analytical** | Input-Output | `input_output` |
| | Data Sufficiency | `data_sufficiency` |

---

## Weakness Quest Title Mapping

```
topic slug → "{TOPIC_NAME} VAULT"

probability     → PROBABILITY VAULT
ratio           → RATIO VAULT
di_tables       → DATA TABLES VAULT
reading_comprehension → READING VAULT
seating_arrangement   → PUZZLE VAULT
```

Generated server-side from slug → display name map in `quest.engine`.

---

## Import Validation

CSV/JSON import must reject rows where:
- `subject` not in: `maths`, `english`, `reasoning`
- `topic` slug not in this document
- `difficulty` not in: `easy`, `medium`, `hard`

---

*End of Topic Taxonomy*
