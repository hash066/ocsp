-- CreateTable
CREATE TABLE "UserProfile" (
    "userId" TEXT NOT NULL,
    "email" TEXT,
    "displayName" TEXT,
    "consentAt" TIMESTAMP(3),
    "socials" JSONB NOT NULL DEFAULT '{}',
    "resumeMeta" JSONB NOT NULL DEFAULT '{}',
    "assetVaultRefs" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "UserAsset" (
    "id" TEXT NOT NULL,
    "userProfileId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "label" TEXT,
    "uri" TEXT,
    "techStack" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "metrics" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Draft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Draft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DraftVariant" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "rationale" TEXT,
    "sequenceStep" INTEGER NOT NULL DEFAULT 1,
    "confidenceScore" DOUBLE PRECISION NOT NULL DEFAULT 0.5,

    CONSTRAINT "DraftVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrategyPattern" (
    "id" TEXT NOT NULL,
    "situation" TEXT NOT NULL,
    "tactic" TEXT NOT NULL,
    "steps" JSONB NOT NULL DEFAULT '[]',
    "examples" JSONB NOT NULL DEFAULT '[]',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sourceUrl" TEXT,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrategyPattern_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserAsset_userProfileId_idx" ON "UserAsset"("userProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "StrategyPattern_dedupeKey_key" ON "StrategyPattern"("dedupeKey");

-- AddForeignKey
ALTER TABLE "UserAsset" ADD CONSTRAINT "UserAsset_userProfileId_fkey" FOREIGN KEY ("userProfileId") REFERENCES "UserProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftVariant" ADD CONSTRAINT "DraftVariant_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;
