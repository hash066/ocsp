import { createHmac, timingSafeEqual } from "node:crypto";

/** Shared HMAC secret for OAuth state (Gmail, GitHub, LinkedIn). Prefer OAUTH_STATE_SECRET in production. */
export function oauthStateSecret(): string {
  return (
    process.env.OAUTH_STATE_SECRET?.trim() ||
    process.env.GOOGLE_OAUTH_STATE_SECRET?.trim() ||
    process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ||
    process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim() ||
    process.env.LINKEDIN_OAUTH_CLIENT_SECRET?.trim() ||
    "dev-only-change-me"
  );
}

export function signOAuthState(userId: string): string {
  const sig = createHmac("sha256", oauthStateSecret()).update(userId).digest("hex");
  return Buffer.from(JSON.stringify({ userId, sig }), "utf8").toString("base64url");
}

export function verifyOAuthState(state: string): { userId: string } | null {
  try {
    const raw = Buffer.from(state, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as { userId?: string; sig?: string };
    if (!parsed.userId || !parsed.sig) return null;
    const expected = createHmac("sha256", oauthStateSecret()).update(parsed.userId).digest("hex");
    const a = Buffer.from(parsed.sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}
