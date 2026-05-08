import Fastify from "fastify";
import { z } from "zod";
import { prisma } from "@oscp/db";

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "intent" }));

  app.get("/intents", async (request) => {
    const { userId } = z.object({ userId: z.string().optional() }).parse(request.query);
    const intents = await prisma.intent.findMany({
      where: userId ? { userId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { intents };
  });

  const port = Number(process.env.PORT ?? 3030);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
