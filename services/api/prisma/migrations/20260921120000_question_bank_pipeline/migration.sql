-- Question bank pipeline: validation status, provenance, batches, attempt items

ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "solution" TEXT;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "subtopic" TEXT;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "question_type" TEXT NOT NULL DEFAULT 'mcq';
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "normalized_text" TEXT;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "tags" JSONB;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "estimated_time_seconds" INTEGER;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "source_type" TEXT NOT NULL DEFAULT 'original_generated';
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "source_reference" TEXT;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "batch_id" TEXT;
ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Existing seeded corpus is live content — promote to validated template_corpus
UPDATE "questions"
SET
  "status" = 'validated',
  "source_type" = 'template_corpus',
  "source_reference" = COALESCE("source_reference", 'WonderRank template corpus')
WHERE ("status" = 'draft' OR "status" IS NULL)
  AND ("solution" IS NULL);

CREATE TABLE IF NOT EXISTS "question_sources" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "source_type" TEXT NOT NULL,
  "url_or_path" TEXT,
  "notes" TEXT,
  "extracted_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "question_sources_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "generation_batches" (
  "id" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL,
  "requested_count" INTEGER NOT NULL,
  "generated_count" INTEGER NOT NULL DEFAULT 0,
  "validated_count" INTEGER NOT NULL DEFAULT 0,
  "rejected_count" INTEGER NOT NULL DEFAULT 0,
  "duplicate_count" INTEGER NOT NULL DEFAULT 0,
  "needs_review_count" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "report" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "generation_batches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "practice_attempt_items" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "question_id" TEXT NOT NULL,
  "session_id" TEXT,
  "selected_answer" INTEGER NOT NULL,
  "is_correct" BOOLEAN NOT NULL,
  "time_ms" INTEGER,
  "subject" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "practice_attempt_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "questions_subject_topic_difficulty_idx" ON "questions"("subject", "topic", "difficulty");
CREATE INDEX IF NOT EXISTS "questions_status_is_active_idx" ON "questions"("status", "is_active");
CREATE INDEX IF NOT EXISTS "questions_batch_id_idx" ON "questions"("batch_id");
CREATE INDEX IF NOT EXISTS "generation_batches_subject_topic_difficulty_idx" ON "generation_batches"("subject", "topic", "difficulty");
CREATE INDEX IF NOT EXISTS "practice_attempt_items_user_id_subject_idx" ON "practice_attempt_items"("user_id", "subject");
CREATE INDEX IF NOT EXISTS "practice_attempt_items_user_id_topic_idx" ON "practice_attempt_items"("user_id", "topic");
CREATE INDEX IF NOT EXISTS "practice_attempt_items_user_id_created_at_idx" ON "practice_attempt_items"("user_id", "created_at");

DO $$ BEGIN
  ALTER TABLE "questions" ADD CONSTRAINT "questions_batch_id_fkey"
    FOREIGN KEY ("batch_id") REFERENCES "generation_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "practice_attempt_items" ADD CONSTRAINT "practice_attempt_items_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "practice_attempt_items" ADD CONSTRAINT "practice_attempt_items_question_id_fkey"
    FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
