import type { FastifyInstance } from "fastify";
import type { Prisma } from "@oscp/db";
import { prisma } from "@oscp/db";
import { signOAuthState, verifyOAuthState } from "@oscp/utils";
import { enrichGitHubOAuthAssets } from "../lib/github-public.js";
import { buildGitHubAuthorizeUrl, exchangeGitHubCode } from "../services/github-oauth.js";

function socialsAsRecord(s: unknown): Record<string, unknown> {
  return s && typeof s === "object" && !Array.isArray(s) ? { ...(s as Record<string, unknown>) } : {};
}

function oauthCallbackHtml(title: string, body: string, ok: boolean): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><title>${title}</title></head>
<body style="font-family:system-ui;padding:2rem;max-width:480px">
  <h1 style="color:${ok ? "#0a0" : "#a00"}">${title}</h1>
  <p>${body}</p>
  <p style="color:#666;font-size:14px">You can close this tab and return to onboarding.</p>
</body></html>`;
}

export async function registerOAuthRoutes(app: FastifyInstance) {
  const appBase = process.env.OSCP_APP_URL?.trim() || "http://localhost:3060";

  app.get("/oauth/github/start", async (request, reply) => {
    const userId = (request.query as { userId?: string }).userId?.trim();
    if (!userId) {
      return reply.status(400).send({ error: "Missing query userId" });
    }
    const profile = await prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) {
      return reply
        .status(404)
        .send({ error: "Unknown userId — submit onboarding first, then authorize." });
    }
    try {
      const url = buildGitHubAuthorizeUrl(signOAuthState(userId));
      return reply.redirect(url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return reply.status(503).send({ error: msg });
    }
  });

  app.get("/oauth/github/callback", async (request, reply) => {
    const q = request.query as { code?: string; state?: string; error?: string };
    if (q.error) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=github&ok=false&error=${encodeURIComponent(q.error)}`,
      );
    }
    if (!q.code || !q.state) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=github&ok=false&error=${encodeURIComponent("Missing code or state")}`,
      );
    }
    const verified = verifyOAuthState(q.state);
    if (!verified) {
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?connected=github&ok=false&error=${encodeURIComponent("Invalid OAuth state")}`,
      );
    }
    try {
      const tokens = await exchangeGitHubCode(q.code);
      const scopes = tokens.scope?.split(/[ ,]+/).filter(Boolean) ?? [];

      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${tokens.access_token}`,
        },
      });
      if (!userRes.ok) {
        throw new Error(`GitHub user ${userRes.status}: ${(await userRes.text()).slice(0, 120)}`);
      }
      const ghUser = (await userRes.json()) as {
        id: number;
        login: string;
        html_url: string;
        avatar_url?: string;
        name?: string | null;
      };

      const expiresAt =
        typeof tokens.expires_in === "number"
          ? new Date(Date.now() + tokens.expires_in * 1000)
          : null;

      await prisma.oAuthProviderConnection.upsert({
        where: { userId_provider: { userId: verified.userId, provider: "github" } },
        create: {
          userId: verified.userId,
          provider: "github",
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token ?? null,
          expiresAt,
          scopes,
          externalId: String(ghUser.id),
          accountLabel: ghUser.login,
          metadata: {
            html_url: ghUser.html_url,
            avatar_url: ghUser.avatar_url,
            name: ghUser.name,
            connectedAt: new Date().toISOString(),
          } as Prisma.InputJsonValue,
        },
        update: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token ?? undefined,
          expiresAt,
          scopes,
          externalId: String(ghUser.id),
          accountLabel: ghUser.login,
          metadata: {
            html_url: ghUser.html_url,
            avatar_url: ghUser.avatar_url,
            name: ghUser.name,
            connectedAt: new Date().toISOString(),
          } as Prisma.InputJsonValue,
        },
      });

      const p = await prisma.userProfile.findUnique({ where: { userId: verified.userId } });
      if (p) {
        const base = socialsAsRecord(p.socials);
        const prevGh = socialsAsRecord(base.github);
        await prisma.userProfile.update({
          where: { userId: verified.userId },
          data: {
            socials: {
              ...base,
              github: {
                ...prevGh,
                profileOrUrl: ghUser.html_url,
                oauthLogin: ghUser.login,
                oauthConnectedAt: new Date().toISOString(),
              },
            } as Prisma.InputJsonValue,
          },
        });
      }

      void enrichGitHubOAuthAssets(verified.userId, tokens.access_token)
        .then((r) => app.log.info({ userId: verified.userId, github: r }, "GitHub OAuth enrich done"))
        .catch((err) =>
          app.log.error({ userId: verified.userId, err: String(err) }, "GitHub OAuth enrich failed"),
        );

      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?userId=${encodeURIComponent(verified.userId)}&connected=github&ok=true`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      app.log.error({ err: msg }, "GitHub OAuth callback failed");
      return reply.redirect(
        `${appBase.replace(/\/$/, "")}/dashboard?userId=${encodeURIComponent(verified.userId)}&connected=github&ok=false&error=${encodeURIComponent(msg)}`,
      );
    }
  });
}
