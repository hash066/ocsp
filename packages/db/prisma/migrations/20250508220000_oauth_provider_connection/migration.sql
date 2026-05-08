-- OAuth tokens for GitHub / LinkedIn (onboarding authorize flow).

CREATE TABLE "OAuthProviderConnection" (
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "expiresAt" TIMESTAMP(3),
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "externalId" TEXT,
    "accountLabel" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OAuthProviderConnection_pkey" PRIMARY KEY ("userId","provider")
);

ALTER TABLE "OAuthProviderConnection" ADD CONSTRAINT "OAuthProviderConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
