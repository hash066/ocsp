import Fastify from "fastify";
import { prisma } from "@oscp/db";
import { registerGmailOAuthRoutes } from "./routes/gmail-oauth.routes.js";

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "message-dispatch" }));

  // Tracking API (consumed by the YouGet UI via onboarding proxy)
  app.get("/outreach/attempts", async (req) => {
    const q = req.query as { userId?: string; take?: string };
    const userId = (q.userId ?? "").trim();
    const take = Math.min(200, Math.max(1, Number(q.take ?? 50)));
    if (!userId) return { userId: "", attempts: [] };
    const attempts = await prisma.outreachAttempt.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take,
    });
    return { userId, attempts };
  });

  await registerGmailOAuthRoutes(app);

  const port = Number(process.env.PORT ?? 3050);
  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`message-dispatch HTTP (OAuth) listening on ${port}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
