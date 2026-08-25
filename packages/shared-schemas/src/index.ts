import { z } from 'zod';

export const SubjectSchema = z.enum(['maths', 'english', 'reasoning']);
export const DifficultySchema = z.enum(['easy', 'medium', 'hard']);
export const SessionTypeSchema = z.enum([
  'practice',
  'mission',
  'quest',
  'exam',
  'game',
  'challenge',
  'arena',
]);

export const VerifyOtpSchema = z.object({
  firebaseIdToken: z.string().min(1),
});

export const SubmitAnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOption: z.number().int().min(0).max(3),
  timeMs: z.number().int().min(0).optional(),
});

export const SubmitSessionSchema = z.object({
  answers: z.array(SubmitAnswerSchema),
  idempotencyKey: z.string().uuid(),
});

export const UpdateProfileSchema = z.object({
  displayName: z.string().min(2).max(32).optional(),
  targetExam: z.string().optional(),
  focusSubjects: z.array(SubjectSchema).optional(),
});

export const OnboardingSchema = z.object({
  displayName: z.string().min(2).max(32),
  targetExam: z.string(),
  focusSubjects: z.array(SubjectSchema).min(1),
  character: z.object({
    faceId: z.string(),
    hairId: z.string(),
    outfitId: z.string(),
  }),
});
