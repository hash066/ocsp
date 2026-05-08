import type { FastifyInstance } from "fastify";
import { google } from "googleapis";
import { prisma } from "@oscp/db";
import {
  buildGmailConsentUrl,
  exchangeCodeForTokens,
  getGmailOAuth2Client,
  GMAIL_SEND_SCOPE,
} from "../services/gmail.js";
import { signOAuthState, verifyOAuthState } from "@oscp/utils";

export async function registerGmailOAuthRoutes(app: FastifyInstance) {
  const appBase = process.env.OSCP_APP_URL?.trim() || "http://localhost:3060";

  app.get("/oauth/gmail/start", async (request, reply) => {
    const userId = (request.query as { userId?: string }).userId?.trim();
    if (!userId) {
      return reply.status(400).send({ error: "Missing query userId" });
    }

    const profile = await prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) {
      return reply
        .status(404)
        .send({ error: "Unknown userId — complete onboarding first (UserProfile row)." });
    }

    try {
      const state = signOAuthState(userId);
      const url = buildGmailConsentUrl(state);
      return reply.redirect(url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return reply.status(500).send({ error: msg });
    }
  });

  app.get("/oauth/gmail/callback", async (request, reply) => {
    const q = request.query as { code?: string; state?: string; error?: string };
    if (q.error) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=gmail&ok=false&error=${encodeURIComponent(q.error)}`,
      );
    }
    if (!q.code || !q.state) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=gmail&ok=false&error=${encodeURIComponent("Missing code or state")}`,
      );
    }

    const verified = verifyOAuthState(q.state);
    if (!verified) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=gmail&ok=false&error=${encodeURIComponent("Invalid OAuth state")}`,
      );
    }

    try {
      const tokens = await exchangeCodeForTokens(q.code);
      if (!tokens.refresh_token) {
        return reply.redirect(
          `${appBase.replace(/\/$/, "")}/dashboard?userId=${encodeURIComponent(verified.userId)}&connected=gmail&ok=false&error=${encodeURIComponent(
            "No refresh_token returned. Revoke OSCP in Google Account settings and reconnect so consent is shown again.",
          )}`,
        );
      }

      const oauth2 = getGmailOAuth2Client();
      oauth2.setCredentials(tokens);
      const oauth2Api = google.oauth2({ version: "v2", auth: oauth2 });
      const me = await oauth2Api.userinfo.get();
      const accountEmail = me.data.email ?? null;

      await prisma.emailProviderConnection.upsert({
        where: {
          userId_provider: { userId: verified.userId, provider: "gmail" },
        },
        create: {
          userId: verified.userId,
          provider: "gmail",
          refreshToken: tokens.refresh_token,
          accountEmail,
          scopes: tokens.scope?.split(" ").filter(Boolean) ?? [GMAIL_SEND_SCOPE],
        },
        update: {
          refreshToken: tokens.refresh_token,
          accountEmail: accountEmail ?? undefined,
          scopes: tokens.scope?.split(" ").filter(Boolean) ?? [GMAIL_SEND_SCOPE],
        },
      });

      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?userId=${encodeURIComponent(verified.userId)}&connected=gmail&ok=true`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?userId=${encodeURIComponent(verified.userId)}&connected=gmail&ok=false&error=${encodeURIComponent(msg)}`,
      );
    }
  });
}
