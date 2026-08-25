-- PYQ attribution + dedup hash
ALTER TABLE "questions" ADD COLUMN "paper_label" TEXT;
ALTER TABLE "questions" ADD COLUMN "question_number" INTEGER;
ALTER TABLE "questions" ADD COLUMN "content_hash" TEXT;

-- Backfill hash for any existing rows (legacy seed)
UPDATE "questions"
SET "content_hash" = lower(hex(randomblob(16)))
WHERE "content_hash" IS NULL;

-- SQLite: recreate unique constraint via new table pattern is heavy;
-- For dev DB, set hash from question text if still null
UPDATE "questions"
SET "content_hash" = 'legacy-' || "id"
WHERE "content_hash" IS NULL OR "content_hash" = '';

CREATE UNIQUE INDEX IF NOT EXISTS "questions_content_hash_key" ON "questions"("content_hash");
CREATE INDEX IF NOT EXISTS "questions_exam_body_exam_year_idx" ON "questions"("exam_body", "exam_year");
