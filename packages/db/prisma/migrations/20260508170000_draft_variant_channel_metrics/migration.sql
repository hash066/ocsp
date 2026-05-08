-- Add channel/subject/recommended/metrics for multi-channel outreach drafts.

ALTER TABLE "DraftVariant"
ADD COLUMN     "channel" TEXT NOT NULL DEFAULT 'email',
ADD COLUMN     "subject" TEXT,
ADD COLUMN     "recommended" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "metrics" JSONB NOT NULL DEFAULT '{}'::jsonb;

