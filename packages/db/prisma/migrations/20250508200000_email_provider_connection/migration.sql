-- CreateTable
CREATE TABLE "EmailProviderConnection" (
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'gmail',
    "refreshToken" TEXT NOT NULL,
    "accountEmail" TEXT,
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailProviderConnection_pkey" PRIMARY KEY ("userId","provider")
);

-- AddForeignKey
ALTER TABLE "EmailProviderConnection" ADD CONSTRAINT "EmailProviderConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
