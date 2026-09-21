import type { DifficultyId, SubjectId } from '../curriculum.js';

export interface DraftQuestion {
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  solution: string;
  subject: SubjectId;
  topic: string;
  subtopic?: string;
  difficulty: DifficultyId;
  tags: string[];
  estimatedTimeSeconds: number;
  sourceType: 'original_generated';
  sourceReference: string;
  questionType: 'mcq';
  /** Structured payload for independent maths validation */
  mathsCheck?: {
    expectedNumeric: number;
    tolerance?: number;
  };
}

export interface ValidationResult {
  ok: boolean;
  status: 'validated' | 'rejected' | 'needs_review';
  reasons: string[];
}

function optionsUnique(options: string[]): boolean {
  const norm = options.map((o) => o.trim().toLowerCase());
  return new Set(norm).size === norm.length;
}

function parseNumericOption(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, '').replace(/%/g, '');
  const m = cleaned.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  return Number(m[0]);
}

export function validateDraft(draft: DraftQuestion): ValidationResult {
  const reasons: string[] = [];

  if (!draft.questionText?.trim()) reasons.push('missing question text');
  if (!Array.isArray(draft.options) || draft.options.length !== 4) {
    reasons.push('must have exactly 4 options');
  } else if (!optionsUnique(draft.options)) {
    reasons.push('duplicate options');
  }
  if (
    typeof draft.correctAnswer !== 'number' ||
    draft.correctAnswer < 0 ||
    draft.correctAnswer > 3
  ) {
    reasons.push('correctAnswer out of range');
  }
  if (!draft.explanation?.trim()) reasons.push('missing explanation');
  if (!draft.solution?.trim()) reasons.push('missing solution');
  if (!draft.subject || !draft.topic || !draft.difficulty) {
    reasons.push('missing subject/topic/difficulty');
  }

  if (draft.options?.length === 4 && draft.correctAnswer >= 0 && draft.correctAnswer <= 3) {
    const correct = draft.options[draft.correctAnswer];
    if (!correct?.trim()) reasons.push('correct option empty');
  }

  if (draft.subject === 'maths' && draft.mathsCheck) {
    const expected = draft.mathsCheck.expectedNumeric;
    const tol = draft.mathsCheck.tolerance ?? 0.01;
    const opt = draft.options?.[draft.correctAnswer];
    const parsed = opt ? parseNumericOption(opt) : null;
    if (parsed === null || !Number.isFinite(parsed)) {
      reasons.push('correct option is not numeric');
    } else if (Math.abs(parsed - expected) > tol) {
      reasons.push(
        `maths recalc mismatch: option=${parsed} expected=${expected}`,
      );
    }
    // Ensure no other option equals expected
    for (let i = 0; i < (draft.options?.length ?? 0); i++) {
      if (i === draft.correctAnswer) continue;
      const v = parseNumericOption(draft.options[i]!);
      if (v !== null && Math.abs(v - expected) <= tol) {
        reasons.push(`distractor ${i} also matches expected answer`);
      }
    }
  }

  if (draft.subject === 'english') {
    if (draft.questionText.length < 8) reasons.push('english stem too short');
  }

  if (draft.subject === 'reasoning') {
    if (draft.questionText.length < 12) reasons.push('reasoning stem too short');
  }

  if (reasons.length === 0) {
    return { ok: true, status: 'validated', reasons: [] };
  }

  const softOnly = reasons.every(
    (r) => r.includes('missing explanation') || r.includes('missing solution'),
  );
  return {
    ok: false,
    status: softOnly ? 'needs_review' : 'rejected',
    reasons,
  };
}
