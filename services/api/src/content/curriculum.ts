/**
 * Configurable WonderRank curriculum — subjects → topics → subtopics.
 * Slugs match SkillNode / Question.topic (see docs/TOPIC-TAXONOMY.md).
 * Topic lists also reflect the accessible SSC CGL Quantitative Aptitude /
 * Reasoning / English syllabus (official PDF). NDLI paper patterns are not
 * claimed here — those sources returned 401 from this environment.
 */

export type SubjectId = 'maths' | 'english' | 'reasoning';
export type DifficultyId = 'easy' | 'medium' | 'hard';

export interface CurriculumTopic {
  slug: string;
  name: string;
  branch: string;
  subtopics: string[];
  /** Official syllabus concept notes (SSC CGL) — not exam questions. */
  syllabusNotes?: string[];
}

export interface CurriculumSubject {
  id: SubjectId;
  name: string;
  topics: CurriculumTopic[];
}

export const CURRICULUM: CurriculumSubject[] = [
  {
    id: 'maths',
    name: 'Maths',
    topics: [
      {
        slug: 'number_system',
        name: 'Number System',
        branch: 'Number',
        subtopics: ['Whole numbers', 'Decimals', 'Fractions', 'Relationships'],
        syllabusNotes: ['SSC CGL Quant: computation of whole numbers, decimals, fractions'],
      },
      { slug: 'hcf_lcm', name: 'HCF & LCM', branch: 'Number', subtopics: ['HCF', 'LCM', 'Applications'] },
      { slug: 'simplification', name: 'Simplification', branch: 'Number', subtopics: ['BODMAS', 'Approximations'] },
      { slug: 'number_series', name: 'Number Series', branch: 'Number', subtopics: ['Missing term', 'Wrong term'] },
      { slug: 'surds_indices', name: 'Surds & Indices', branch: 'Number', subtopics: ['Laws of indices', 'Surds'] },
      {
        slug: 'percentages',
        name: 'Percentages',
        branch: 'Arithmetic',
        subtopics: [
          'Basic percentage',
          'Percentage increase',
          'Percentage decrease',
          'Successive percentage change',
          'Percentage of a quantity',
          'Exam pass/fail percentages',
        ],
        syllabusNotes: [
          'SSC CGL Quant: Percentages',
          'Internal concept inventory: successive change, income spending chains, overlap (from WonderRank templates — concepts only)',
        ],
      },
      { slug: 'ratio', name: 'Ratio & Proportion', branch: 'Arithmetic', subtopics: ['Simple ratio', 'Proportion', 'Partnership share'] },
      { slug: 'profit_loss', name: 'Profit & Loss', branch: 'Arithmetic', subtopics: ['Profit %', 'Loss %', 'Discount', 'Marked price'] },
      { slug: 'interest', name: 'Simple & Compound Interest', branch: 'Arithmetic', subtopics: ['SI', 'CI', 'Difference SI-CI'] },
      { slug: 'time_work', name: 'Time & Work', branch: 'Arithmetic', subtopics: ['Work rate', 'Combined work', 'Efficiency'] },
      { slug: 'time_speed_distance', name: 'Time, Speed & Distance', branch: 'Arithmetic', subtopics: ['Average speed', 'Relative speed'] },
      { slug: 'averages', name: 'Averages', branch: 'Arithmetic', subtopics: ['Mean', 'Weighted average'] },
      { slug: 'mixtures', name: 'Mixtures & Alligations', branch: 'Arithmetic', subtopics: ['Alligation', 'Replacement'] },
      { slug: 'ages', name: 'Ages', branch: 'Arithmetic', subtopics: ['Present ages', 'Age ratios'] },
      { slug: 'partnership', name: 'Partnership', branch: 'Arithmetic', subtopics: ['Capital share', 'Time-weighted'] },
      { slug: 'boats_streams', name: 'Boats & Streams', branch: 'Arithmetic', subtopics: ['Upstream', 'Downstream'] },
      { slug: 'pipes_cisterns', name: 'Pipes & Cisterns', branch: 'Arithmetic', subtopics: ['Filling', 'Emptying'] },
      { slug: 'linear_equations', name: 'Linear Equations', branch: 'Algebra', subtopics: ['One variable', 'Two variables'] },
      { slug: 'quadratic_equations', name: 'Quadratic Equations', branch: 'Algebra', subtopics: ['Roots', 'Factorisation'] },
      { slug: 'mensuration', name: 'Mensuration', branch: 'Geometry', subtopics: ['2D area', '3D volume'] },
      { slug: 'geometry_basics', name: 'Geometry Basics', branch: 'Geometry', subtopics: ['Triangles', 'Circles', 'Polygons'] },
      { slug: 'probability', name: 'Probability', branch: 'Advanced', subtopics: ['Simple events', 'Cards/dice'] },
      { slug: 'permutation_combination', name: 'Permutation & Combination', branch: 'Advanced', subtopics: ['nPr', 'nCr'] },
      { slug: 'di_tables', name: 'Data Interpretation — Tables', branch: 'Data Interpretation', subtopics: ['Table reading'] },
      { slug: 'di_bar', name: 'Data Interpretation — Bar Charts', branch: 'Data Interpretation', subtopics: ['Bar comparison'] },
      { slug: 'di_pie', name: 'Data Interpretation — Pie Charts', branch: 'Data Interpretation', subtopics: ['Sector %'] },
      { slug: 'di_line', name: 'Data Interpretation — Line Graphs', branch: 'Data Interpretation', subtopics: ['Trends'] },
      { slug: 'di_caselets', name: 'Data Interpretation — Caselets', branch: 'Data Interpretation', subtopics: ['Paragraph DI'] },
    ],
  },
  {
    id: 'english',
    name: 'English',
    topics: [
      { slug: 'reading_comprehension', name: 'Reading Comprehension', branch: 'Reading', subtopics: ['Main idea', 'Inference'] },
      { slug: 'error_spotting', name: 'Error Spotting', branch: 'Grammar', subtopics: ['Agreement', 'Tense', 'Articles'] },
      { slug: 'fill_blanks', name: 'Fill in the Blanks', branch: 'Grammar', subtopics: ['Vocabulary', 'Grammar'] },
      { slug: 'cloze_test', name: 'Cloze Test', branch: 'Grammar', subtopics: ['Passage blanks'] },
      { slug: 'sentence_improvement', name: 'Sentence Improvement', branch: 'Grammar', subtopics: ['Correction'] },
      { slug: 'active_passive', name: 'Active & Passive Voice', branch: 'Grammar', subtopics: ['Voice conversion'] },
      { slug: 'direct_indirect', name: 'Direct & Indirect Speech', branch: 'Grammar', subtopics: ['Narration'] },
      { slug: 'para_jumbles', name: 'Para Jumbles', branch: 'Verbal', subtopics: ['Sentence order'] },
      { slug: 'vocabulary', name: 'Vocabulary', branch: 'Verbal', subtopics: ['Usage'] },
      { slug: 'word_usage', name: 'Word Usage', branch: 'Verbal', subtopics: ['Context'] },
      { slug: 'synonyms_antonyms', name: 'Synonyms & Antonyms', branch: 'Verbal', subtopics: ['Synonyms', 'Antonyms'] },
      { slug: 'idioms_phrases', name: 'Idioms & Phrases', branch: 'Verbal', subtopics: ['Meaning'] },
      { slug: 'one_word_substitution', name: 'One Word Substitution', branch: 'Verbal', subtopics: ['Substitution'] },
      { slug: 'spelling', name: 'Spelling', branch: 'Verbal', subtopics: ['Common errors'] },
    ],
  },
  {
    id: 'reasoning',
    name: 'Reasoning',
    topics: [
      { slug: 'seating_arrangement', name: 'Seating Arrangement', branch: 'Puzzles', subtopics: ['Linear', 'Circular'] },
      { slug: 'floor_puzzles', name: 'Floor Puzzles', branch: 'Puzzles', subtopics: ['Floor based'] },
      { slug: 'box_puzzles', name: 'Box Puzzles', branch: 'Puzzles', subtopics: ['Stacking'] },
      { slug: 'syllogism', name: 'Syllogism', branch: 'Logical', subtopics: ['Conclusions'] },
      { slug: 'inequality', name: 'Inequality', branch: 'Logical', subtopics: ['Coded inequality'] },
      { slug: 'blood_relations', name: 'Blood Relations', branch: 'Logical', subtopics: ['Family tree'] },
      { slug: 'direction_sense', name: 'Direction Sense', branch: 'Logical', subtopics: ['Path', 'Distance'] },
      { slug: 'coding_decoding', name: 'Coding-Decoding', branch: 'Logical', subtopics: ['Letter', 'Number'] },
      { slug: 'order_ranking', name: 'Order & Ranking', branch: 'Logical', subtopics: ['Ranks'] },
      { slug: 'analogy', name: 'Analogy', branch: 'Logical', subtopics: ['Semantic', 'Number'] },
      { slug: 'classification', name: 'Classification', branch: 'Logical', subtopics: ['Odd one out'] },
      { slug: 'letter_series', name: 'Letter Series', branch: 'Logical', subtopics: ['Alphabet series'] },
      { slug: 'calendar', name: 'Calendar', branch: 'Logical', subtopics: ['Day of week'] },
      { slug: 'clock', name: 'Clock', branch: 'Logical', subtopics: ['Angles', 'Time'] },
      { slug: 'venn_diagrams', name: 'Venn Diagrams', branch: 'Logical', subtopics: ['Sets'] },
      { slug: 'statement_conclusion', name: 'Statement & Conclusion', branch: 'Verbal reasoning', subtopics: ['Conclusions'] },
      { slug: 'statement_assumption', name: 'Statement & Assumption', branch: 'Verbal reasoning', subtopics: ['Assumptions'] },
      { slug: 'cause_effect', name: 'Cause & Effect', branch: 'Verbal reasoning', subtopics: ['Cause', 'Effect'] },
      { slug: 'input_output', name: 'Input-Output', branch: 'Analytical', subtopics: ['Machine input'] },
      { slug: 'data_sufficiency', name: 'Data Sufficiency', branch: 'Analytical', subtopics: ['Two statements'] },
    ],
  },
];

export function getSubject(id: SubjectId): CurriculumSubject | undefined {
  return CURRICULUM.find((s) => s.id === id);
}

export function getTopic(subject: SubjectId, slug: string): CurriculumTopic | undefined {
  return getSubject(subject)?.topics.find((t) => t.slug === slug);
}

export function isValidTopic(subject: SubjectId, slug: string): boolean {
  return Boolean(getTopic(subject, slug));
}

export function allSkillNodes(): Array<{ subject: SubjectId; name: string; slug: string; sortOrder: number }> {
  const out: Array<{ subject: SubjectId; name: string; slug: string; sortOrder: number }> = [];
  for (const sub of CURRICULUM) {
    sub.topics.forEach((t, i) => {
      out.push({ subject: sub.id, name: t.name, slug: t.slug, sortOrder: i + 1 });
    });
  }
  return out;
}

export function listTopicSlugs(subject?: SubjectId): string[] {
  if (subject) return getSubject(subject)?.topics.map((t) => t.slug) ?? [];
  return CURRICULUM.flatMap((s) => s.topics.map((t) => t.slug));
}
