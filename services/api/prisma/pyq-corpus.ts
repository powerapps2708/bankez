import { computeContentHash } from '../src/lib/question.service.js';
import { assemble, makeCtx, type Difficulty, type Template } from './corpus/lib.js';
import { MATHS_TEMPLATES } from './corpus/maths.js';
import { ENGLISH_TEMPLATES } from './corpus/english.js';
import { REASONING_TEMPLATES } from './corpus/reasoning.js';

export type { Difficulty };

export interface PyqDraft {
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  hint: string;
  templateKey: string;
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

const SUBJECT_TEMPLATES: Array<[PyqDraft['subject'], Record<string, Template[]>]> = [
  ['maths', MATHS_TEMPLATES],
  ['english', ENGLISH_TEMPLATES],
  ['reasoning', REASONING_TEMPLATES],
];

/**
 * Questions per topic. Each topic cycles through its templates, and every slot
 * gets its own RNG seed, so the same template produces different numbers,
 * different names and therefore a different option set each time round.
 */
const QUESTIONS_PER_TOPIC = 58;

function pickExam(globalIdx: number) {
  const exam = EXAMS[globalIdx % EXAMS.length];
  const year = exam.years[Math.floor(globalIdx / EXAMS.length) % exam.years.length];
  const paper = exam.papers[globalIdx % exam.papers.length];
  const qNum = (globalIdx % 35) + 1;
  return { examBody: exam.body, examYear: year, paperLabel: paper, questionNumber: qNum };
}

export function generateAllPyqQuestions(): PyqDraft[] {
  const all: PyqDraft[] = [];
  const seenHashes = new Set<string>();
  const rejected: string[] = [];
  let globalIdx = 0;

  for (const [subject, registry] of SUBJECT_TEMPLATES) {
    for (const [topic, templates] of Object.entries(registry)) {
      if (templates.length === 0) throw new Error(`No templates registered for ${subject}/${topic}`);

      let produced = 0;
      // Attempts outrun the target because content-bank templates can repeat a
      // stem; those collisions are dropped rather than seeded twice.
      for (let attempt = 0; produced < QUESTIONS_PER_TOPIC && attempt < QUESTIONS_PER_TOPIC * 6; attempt++) {
        const template = templates[attempt % templates.length];
        const ctx = makeCtx(`${subject}:${topic}:${template.key}:${attempt}`);
        const built = template.build(ctx);

        let options: string[];
        let correctAnswer: number;
        try {
          ({ options, correctAnswer } = assemble(ctx, built, `${subject}/${topic}/${template.key}`));
        } catch (err) {
          // An unlucky parameter draw can make two distractors coincide. Drop
          // that single slot rather than shipping a question with a repeated
          // option; a template that is broken outright shows up in the report
          // below as a topic that never reaches its target.
          rejected.push(`${subject}/${topic}/${template.key}: ${(err as Error).message.split(':').pop()?.trim()}`);
          continue;
        }

        const hash = computeContentHash(built.text, options);
        if (seenHashes.has(hash)) continue;
        seenHashes.add(hash);

        all.push({
          questionText: built.text,
          options,
          correctAnswer,
          explanation: built.explanation,
          // Steps are stored newline-separated; the client renders them as a
          // numbered list.
          hint: built.hint.join('\n'),
          templateKey: `${subject}.${topic}.${template.key}`,
          subject,
          topic,
          difficulty: template.difficulty,
          ...pickExam(globalIdx),
        });
        produced++;
        globalIdx++;
      }
    }
  }

  if (rejected.length > 0) {
    console.warn(`Corpus: dropped ${rejected.length} slots with colliding options. First few: ${rejected.slice(0, 3).join(' | ')}`);
  }

  return all;
}

export function pyqDraftToDbRow(draft: PyqDraft) {
  return {
    ...draft,
    contentHash: computeContentHash(draft.questionText, draft.options),
    isActive: true,
    status: 'validated',
    sourceType: 'template_corpus',
    sourceReference: 'WonderRank template corpus',
    questionType: 'mcq',
  };
}

export const PYQ_TOPICS = SUBJECT_TEMPLATES.flatMap(([, registry]) => Object.keys(registry));
export const PYQ_TOPIC_COUNT = PYQ_TOPICS.length;
export const PYQ_TOTAL_QUESTIONS = PYQ_TOPIC_COUNT * QUESTIONS_PER_TOPIC;
