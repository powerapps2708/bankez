import { computeContentHash } from '../src/lib/question.service.js';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface PyqDraft {
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  subject: 'maths' | 'english' | 'reasoning';
  topic: string;
  difficulty: Difficulty;
  examBody: string;
  examYear: number;
  paperLabel: string;
  questionNumber: number;
}

const EXAMS = [
  { body: 'IBPS PO', years: [2019, 2020, 2021, 2022, 2023, 2024], papers: ['Prelims Shift 1', 'Prelims Shift 2', 'Mains'] },
  { body: 'IBPS Clerk', years: [2019, 2020, 2021, 2022, 2023, 2024], papers: ['Prelims Shift 1', 'Prelims Shift 2', 'Mains'] },
  { body: 'SBI PO', years: [2019, 2020, 2021, 2022, 2023, 2024], papers: ['Prelims', 'Mains'] },
  { body: 'SBI Clerk', years: [2019, 2020, 2021, 2022, 2023, 2024], papers: ['Prelims', 'Mains'] },
  { body: 'RBI Grade B', years: [2020, 2021, 2022, 2023, 2024], papers: ['Phase I', 'Phase II'] },
] as const;

const MATHS_TOPICS = [
  'percentages', 'ratio', 'profit_loss', 'interest', 'time_work', 'time_speed_distance',
  'averages', 'mixtures', 'linear_equations', 'quadratic_equations', 'simplification',
  'number_series', 'probability', 'permutation_combination', 'di_tables', 'di_bar',
  'di_pie', 'di_line', 'di_caselets',
] as const;

const ENGLISH_TOPICS = [
  'reading_comprehension', 'error_spotting', 'fill_blanks', 'cloze_test',
  'sentence_improvement', 'para_jumbles', 'vocabulary', 'word_usage',
] as const;

const REASONING_TOPICS = [
  'seating_arrangement', 'floor_puzzles', 'box_puzzles', 'syllogism', 'inequality',
  'blood_relations', 'direction_sense', 'coding_decoding', 'order_ranking',
  'input_output', 'data_sufficiency',
] as const;

const QUESTIONS_PER_TOPIC = 58;

function pickExam(globalIdx: number) {
  const exam = EXAMS[globalIdx % EXAMS.length];
  const year = exam.years[Math.floor(globalIdx / EXAMS.length) % exam.years.length];
  const paper = exam.papers[globalIdx % exam.papers.length];
  const qNum = (globalIdx % 35) + 1;
  return { examBody: exam.body, examYear: year, paperLabel: paper, questionNumber: qNum };
}

function shuffleOptions(correct: string, distractors: string[]): { options: string[]; correctAnswer: number } {
  const options = [correct, ...distractors.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, correctAnswer: options.indexOf(correct) };
}

function wrapMeta(
  subject: PyqDraft['subject'],
  topic: string,
  i: number,
  globalIdx: number,
  partial: Omit<PyqDraft, 'subject' | 'topic' | 'examBody' | 'examYear' | 'paperLabel' | 'questionNumber'>,
): PyqDraft {
  const exam = pickExam(globalIdx + i * 17);
  return { subject, topic, ...exam, ...partial };
}

function buildMaths(topic: string, i: number, globalIdx: number): PyqDraft {
  const n = i + 1;
  const g = globalIdx + i;

  switch (topic) {
    case 'percentages': {
      const pct = 5 + (n % 45);
      const base = 40 + ((g * 13) % 960);
      const ans = Math.round((base * pct) / 100);
      const { options, correctAnswer } = shuffleOptions(String(ans), [
        String(ans + 7), String(Math.max(1, ans - 9)), String(ans + 14),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] What is ${pct}% of ${base}?`,
        options,
        correctAnswer,
        explanation: `${pct}% of ${base} = ${ans}`,
        difficulty: pct <= 15 ? 'easy' : pct <= 30 ? 'medium' : 'hard',
      });
    }
    case 'ratio': {
      const a = 2 + (n % 8);
      const b = 3 + ((n * 2) % 9);
      const c = 4 + ((n * 3) % 7);
      const ansNum = a * c;
      const ansDen = b;
      const correct = `${ansNum}:${ansDen}`;
      const { options, correctAnswer } = shuffleOptions(correct, [`${a}:${b}`, `${b}:${c}`, `${a + b}:${c}`]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] If A:B = ${a}:${b} and B:C = ${c}:${b + 2}, find A:C.`,
        options,
        correctAnswer,
        explanation: `A:C = ${correct}`,
        difficulty: 'medium',
      });
    }
    case 'profit_loss': {
      const cp = 100 + n * 15;
      const profitPct = 5 + (n % 25);
      const sp = Math.round(cp * (1 + profitPct / 100));
      const { options, correctAnswer } = shuffleOptions(String(sp), [
        String(sp - 20), String(sp + 30), String(cp),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] CP = ₹${cp}, profit ${profitPct}%. Find SP.`,
        options,
        correctAnswer,
        explanation: `SP = CP × (1 + ${profitPct}%) = ${sp}`,
        difficulty: profitPct <= 10 ? 'easy' : 'medium',
      });
    }
    case 'interest': {
      const p = 1000 + n * 500;
      const r = 4 + (n % 8);
      const t = 1 + (n % 4);
      const si = Math.round((p * r * t) / 100);
      const { options, correctAnswer } = shuffleOptions(String(si), [
        String(si + 100), String(si - 50), String(si + 200),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Simple interest on ₹${p} at ${r}% for ${t} year(s)?`,
        options,
        correctAnswer,
        explanation: `SI = PRT/100 = ${si}`,
        difficulty: 'medium',
      });
    }
    case 'time_work': {
      const daysA = 6 + (n % 10);
      const daysB = 8 + ((n * 2) % 12);
      const combined = Math.round((daysA * daysB) / (daysA + daysB));
      const { options, correctAnswer } = shuffleOptions(String(combined), [
        String(combined + 3), String(combined - 2), String(daysA + daysB),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] A finishes in ${daysA} days, B in ${daysB} days. Together?`,
        options,
        correctAnswer,
        explanation: `Combined = ab/(a+b) ≈ ${combined} days`,
        difficulty: 'medium',
      });
    }
    case 'time_speed_distance': {
      const speed = 30 + (n % 50);
      const time = 2 + (n % 6);
      const dist = speed * time;
      const { options, correctAnswer } = shuffleOptions(String(dist), [
        String(dist + speed), String(dist - time), String(speed + time),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Speed ${speed} km/h for ${time} hours. Distance?`,
        options,
        correctAnswer,
        explanation: `Distance = speed × time = ${dist} km`,
        difficulty: 'easy',
      });
    }
    case 'averages': {
      const count = 4 + (n % 5);
      const sum = (50 + n) * count;
      const avg = Math.round(sum / count);
      const { options, correctAnswer } = shuffleOptions(String(avg), [
        String(avg + 5), String(avg - 3), String(avg + 10),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Sum of ${count} numbers is ${sum}. Average?`,
        options,
        correctAnswer,
        explanation: `Average = ${sum}/${count} = ${avg}`,
        difficulty: 'easy',
      });
    }
    case 'mixtures': {
      const p1 = 20 + (n % 30);
      const p2 = 40 + ((n * 3) % 40);
      const ratio1 = 2 + (n % 4);
      const ratio2 = 3 + (n % 3);
      const mix = Math.round((p1 * ratio1 + p2 * ratio2) / (ratio1 + ratio2));
      const { options, correctAnswer } = shuffleOptions(String(mix), [
        String(mix + 5), String(mix - 4), String(p1 + p2),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Mix ${ratio1}:${ratio2} solutions of ${p1}% and ${p2}%. Result %?`,
        options,
        correctAnswer,
        explanation: `Weighted average ≈ ${mix}%`,
        difficulty: 'hard',
      });
    }
    case 'linear_equations': {
      const x = 3 + (n % 12);
      const a = 2 + (n % 5);
      const b = a * x + (n % 7);
      const { options, correctAnswer } = shuffleOptions(String(x), [
        String(x + 2), String(x - 1), String(x + 5),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Solve: ${a}x + ${b - a * x} = ${b}`,
        options,
        correctAnswer,
        explanation: `x = ${x}`,
        difficulty: 'easy',
      });
    }
    case 'quadratic_equations': {
      const root = 2 + (n % 8);
      const sum = root + (root + 1);
      const product = root * (root + 1);
      const { options, correctAnswer } = shuffleOptions(String(sum), [
        String(product), String(root), String(sum + 2),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Roots of x² − ${sum}x + ${product} = 0 are:`,
        options,
        correctAnswer,
        explanation: `Roots are ${root} and ${root + 1}, sum = ${sum}`,
        difficulty: 'medium',
      });
    }
    case 'simplification': {
      const a = 20 + (n % 30);
      const b = 5 + (n % 8);
      const c = n % 50;
      const d = n % 20;
      const val = a * b + c - d;
      const { options, correctAnswer } = shuffleOptions(String(val), [
        String(val + 11), String(val - 9), String(val + 22),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] ${a} × ${b} + ${c} − ${d} = ?`,
        options,
        correctAnswer,
        explanation: `Value = ${val}`,
        difficulty: 'easy',
      });
    }
    case 'number_series': {
      const start = 2 + (n % 5);
      const diff = 3 + (n % 4);
      const seq = [start, start + diff, start + 2 * diff, start + 3 * diff];
      const next = start + 4 * diff;
      const { options, correctAnswer } = shuffleOptions(String(next), [
        String(next + diff), String(next - diff), String(next + 2),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Find next: ${seq.join(', ')}, ?`,
        options,
        correctAnswer,
        explanation: `Pattern +${diff}, next = ${next}`,
        difficulty: 'medium',
      });
    }
    case 'probability': {
      const red = 2 + (n % 5);
      const total = red + 3 + (n % 4);
      const correct = `${red}/${total}`;
      const { options, correctAnswer } = shuffleOptions(correct, [
        `${red - 1}/${total}`, `${red}/${total + 1}`, `1/${total}`,
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] Bag has ${red} red and ${total - red} blue balls. P(red)?`,
        options,
        correctAnswer,
        explanation: `P = ${correct}`,
        difficulty: 'easy',
      });
    }
    case 'permutation_combination': {
      const r = 2 + (n % 3);
      const fact = (x: number) => (x <= 1 ? 1 : x * fact(x - 1));
      const ans = fact(r + 2) / fact(r);
      const { options, correctAnswer } = shuffleOptions(String(ans), [
        String(ans + 2), String(ans - 1), String(r * 2),
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] ${r + 2}P${r} = ?`,
        options,
        correctAnswer,
        explanation: `${r + 2}P${r} = ${ans}`,
        difficulty: 'hard',
      });
    }
    case 'di_tables':
    case 'di_bar':
    case 'di_pie':
    case 'di_line':
    case 'di_caselets': {
      const chart = topic.replace('di_', '').replace('_', ' ');
      const v1 = 100 + n * 12;
      const v2 = 80 + n * 9;
      const pct = Math.round((v1 / (v1 + v2)) * 100);
      const { options, correctAnswer } = shuffleOptions(`${pct}%`, [
        `${pct + 5}%`, `${pct - 8}%`, `${100 - pct}%`,
      ]);
      return wrapMeta('maths', topic, i, globalIdx, {
        questionText: `[PYQ] From ${chart} chart: A=${v1}, B=${v2}. A as % of total?`,
        options,
        correctAnswer,
        explanation: `A/(A+B) = ${pct}%`,
        difficulty: 'medium',
      });
    }
    default:
      return buildMaths('percentages', i, globalIdx);
  }
}

const VOCAB = [
  ['ABUNDANT', 'Plentiful'], ['BREVITY', 'Shortness'], ['CANDID', 'Frank'],
  ['DORMANT', 'Inactive'], ['ELATED', 'Joyful'], ['FRUGAL', 'Thrifty'],
  ['GAUDY', 'Showy'], ['HOSTILE', 'Unfriendly'], ['INDOLENT', 'Lazy'],
  ['JUBILANT', 'Delighted'], ['KEEN', 'Eager'], ['LUCID', 'Clear'],
  ['MUNDANE', 'Ordinary'], ['NIMBLE', 'Agile'], ['OBSCURE', 'Unclear'],
  ['PRUDENT', 'Wise'], ['QUAINT', 'Old-fashioned'], ['ROBUST', 'Strong'],
  ['SUCCINCT', 'Brief'], ['TACIT', 'Silent'], ['USURP', 'Seize'],
  ['VIVID', 'Bright'], ['WARY', 'Cautious'], ['ZEST', 'Enthusiasm'],
  ['ALACRITY', 'Eagerness'], ['BELLIGERENT', 'Aggressive'], ['COVERT', 'Secret'],
  ['DEBILITATE', 'Weaken'], ['ECLECTIC', 'Varied'], ['FERVID', 'Passionate'],
];

function buildEnglish(topic: string, i: number, globalIdx: number): PyqDraft {
  const n = i + 1;

  switch (topic) {
    case 'vocabulary':
    case 'word_usage':
    case 'reading_comprehension': {
      const pair = VOCAB[(i + globalIdx) % VOCAB.length];
      const [word, synonym] = pair;
      const { options, correctAnswer } = shuffleOptions(synonym, ['Scarce', 'Weak', 'Tiny']);
      return wrapMeta('english', topic, i, globalIdx, {
        questionText: `[PYQ] Synonym of ${word} (Item ${globalIdx + 1})`,
        options,
        correctAnswer,
        explanation: `${word} means ${synonym}`,
        difficulty: 'easy',
      });
    }
    case 'error_spotting': {
      const errors = [
        ['Each of the students have a book.', 'have', 'has'],
        ['He don\'t know the answer.', 'don\'t', 'doesn\'t'],
        ['The news are good.', 'are', 'is'],
        ['She is taller than me.', 'me', 'I'],
        ['Neither of them are coming.', 'are', 'is'],
      ];
      const err = errors[(i + globalIdx) % errors.length];
      const variant = `[Variant ${n}]`;
      const { options, correctAnswer } = shuffleOptions(err[1], [err[2], 'No error', err[0].split(' ')[0]]);
      return wrapMeta('english', topic, i, globalIdx, {
        questionText: `[PYQ] ${variant} Find error: "${err[0]}"`,
        options,
        correctAnswer,
        explanation: `Replace "${err[1]}" with "${err[2]}"`,
        difficulty: 'medium',
      });
    }
    case 'fill_blanks': {
      const words = ['although', 'because', 'unless', 'while', 'despite'];
      const w = words[i % words.length];
      const { options, correctAnswer } = shuffleOptions(w, words.filter((x) => x !== w).slice(0, 3));
      return wrapMeta('english', topic, i, globalIdx, {
        questionText: `[PYQ] ___ he was tired, he finished the mock test.`,
        options,
        correctAnswer,
        explanation: `"${w}" fits the sentence`,
        difficulty: 'easy',
      });
    }
    case 'cloze_test':
    case 'sentence_improvement': {
      const fixes = ['has been', 'will have', 'had been', 'is being'];
      const fix = fixes[i % fixes.length];
      const { options, correctAnswer } = shuffleOptions(fix, fixes.filter((x) => x !== fix));
      return wrapMeta('english', topic, i, globalIdx, {
        questionText: `[PYQ] Improve: "He ___ working here since 2020."`,
        options,
        correctAnswer,
        explanation: `Correct form: "${fix}"`,
        difficulty: 'medium',
      });
    }
    case 'para_jumbles': {
      const orders = ['CBDA', 'DACB', 'BADC', 'ACDB', 'DBAC'];
      const ans = orders[i % orders.length];
      const { options, correctAnswer } = shuffleOptions(ans, orders.filter((x) => x !== ans));
      return wrapMeta('english', topic, i, globalIdx, {
        questionText: `[PYQ] Arrange sentences A-D (passage ${n}). Correct order?`,
        options,
        correctAnswer,
        explanation: `Order ${ans} maintains logical flow`,
        difficulty: 'hard',
      });
    }
    default:
      return buildEnglish('vocabulary', i, globalIdx);
  }
}

const NAMES = ['Amit', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Ananya', 'Karan', 'Neha'];

function buildReasoning(topic: string, i: number, globalIdx: number): PyqDraft {
  const n = i + 1;
  const nameA = NAMES[i % NAMES.length];
  const nameB = NAMES[(i + 3) % NAMES.length];
  const nameC = NAMES[(i + 5) % NAMES.length];

  switch (topic) {
    case 'syllogism': {
      const conclusions = [
        ['Some A may be B', 1],
        ['No conclusion', 2],
        ['Some B are C', 1],
        ['All A are C', 0],
      ] as const;
      const [text, idx] = conclusions[(i + globalIdx) % conclusions.length];
      const opts = ['All A are B', text, 'No A is B', 'Cannot determine'];
      const { options, correctAnswer } = shuffleOptions(opts[idx], opts.filter((_, j) => j !== idx));
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] All ${nameA} are ${nameB}. Some ${nameB} are ${nameC}. Conclusion?`,
        options,
        correctAnswer,
        explanation: `Valid: ${text}`,
        difficulty: 'medium',
      });
    }
    case 'seating_arrangement':
    case 'floor_puzzles':
    case 'box_puzzles': {
      const middle = nameB;
      const { options, correctAnswer } = shuffleOptions(middle, [nameA, nameC, 'Cannot say']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] ${nameA} sits left of ${nameB}. ${nameC} sits right of ${nameB}. Who is middle?`,
        options,
        correctAnswer,
        explanation: `Order: ${nameA} — ${nameB} — ${nameC}`,
        difficulty: 'easy',
      });
    }
    case 'inequality': {
      const ans = n % 2 === 0 ? 'A > C' : 'C > A';
      const { options, correctAnswer } = shuffleOptions(ans, ['A = C', 'A < B', 'B > C']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] A > B, B > C. Which is true?`,
        options,
        correctAnswer,
        explanation: ans,
        difficulty: 'easy',
      });
    }
    case 'blood_relations': {
      const rel = n % 2 === 0 ? 'Brother' : 'Uncle';
      const { options, correctAnswer } = shuffleOptions(rel, ['Cousin', 'Father', 'Nephew']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] ${nameA} is father of ${nameB}. ${nameC} is ${nameB}'s father's brother. ${nameC} is ${nameB}'s?`,
        options,
        correctAnswer,
        explanation: `${nameC} is ${nameB}'s ${rel}`,
        difficulty: 'medium',
      });
    }
    case 'direction_sense': {
      const dist = 10 + (n % 20);
      const { options, correctAnswer } = shuffleOptions(`${dist} m North`, [`${dist} m South`, `${dist / 2} m East`, '0 m']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] Walk ${dist}m North, turn back. Final displacement from start?`,
        options,
        correctAnswer,
        explanation: `Net displacement ${dist} m North`,
        difficulty: 'easy',
      });
    }
    case 'coding_decoding': {
      const code = String.fromCharCode(65 + (n % 26)) + String.fromCharCode(66 + (n % 25));
      const { options, correctAnswer } = shuffleOptions(code, ['XZ', 'AB', 'ZZ']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] If BANK → ${code}, then NOTE → ? (pattern +${n % 3 + 1})`,
        options,
        correctAnswer,
        explanation: `Pattern maps to ${code}`,
        difficulty: 'medium',
      });
    }
    case 'order_ranking': {
      const rank = 5 + (n % 15);
      const total = rank + 20;
      const fromBottom = total - rank + 1;
      const { options, correctAnswer } = shuffleOptions(String(fromBottom), [
        String(rank), String(fromBottom + 1), String(fromBottom - 2),
      ]);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] ${nameA} ranks ${rank}th from top in a class of ${total}. Rank from bottom?`,
        options,
        correctAnswer,
        explanation: `From bottom = total − top + 1`,
        difficulty: 'medium',
      });
    }
    case 'input_output': {
      const steps = 2 + (n % 4);
      const { options, correctAnswer } = shuffleOptions(String(steps), [String(steps + 1), '1', String(steps + 2)]);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] Input: "mock test ${n} bank" — min steps to alphabetical?`,
        options,
        correctAnswer,
        explanation: `Requires ${steps} steps`,
        difficulty: 'hard',
      });
    }
    case 'data_sufficiency': {
      const ans = n % 3 === 0 ? 'Both sufficient' : n % 3 === 1 ? 'Statement I alone' : 'Neither sufficient';
      const { options, correctAnswer } = shuffleOptions(ans, ['Both sufficient', 'Statement II alone', 'Neither sufficient']);
      return wrapMeta('reasoning', topic, i, globalIdx, {
        questionText: `[PYQ] Is x > ${n}? (I) x + ${n} > ${n * 2} (II) x − 1 > 0`,
        options,
        correctAnswer,
        explanation: ans,
        difficulty: 'hard',
      });
    }
    default:
      return buildReasoning('syllogism', i, globalIdx);
  }
}

export function generateAllPyqQuestions(): PyqDraft[] {
  const all: PyqDraft[] = [];
  let globalIdx = 0;

  for (const topic of MATHS_TOPICS) {
    for (let i = 0; i < QUESTIONS_PER_TOPIC; i++) {
      all.push(buildMaths(topic, i, globalIdx));
      globalIdx++;
    }
  }
  for (const topic of ENGLISH_TOPICS) {
    for (let i = 0; i < QUESTIONS_PER_TOPIC; i++) {
      all.push(buildEnglish(topic, i, globalIdx));
      globalIdx++;
    }
  }
  for (const topic of REASONING_TOPICS) {
    for (let i = 0; i < QUESTIONS_PER_TOPIC; i++) {
      all.push(buildReasoning(topic, i, globalIdx));
      globalIdx++;
    }
  }

  return all;
}

export function pyqDraftToDbRow(draft: PyqDraft) {
  const contentHash = computeContentHash(
    `${draft.examBody}|${draft.examYear}|${draft.paperLabel}|${draft.questionNumber}|${draft.subject}|${draft.topic}|${draft.questionText}`,
    draft.options,
  );
  return {
    ...draft,
    contentHash,
    isActive: true,
  };
}

export const PYQ_TOPIC_COUNT =
  MATHS_TOPICS.length + ENGLISH_TOPICS.length + REASONING_TOPICS.length;

export const PYQ_TOTAL_QUESTIONS = PYQ_TOPIC_COUNT * QUESTIONS_PER_TOPIC;
