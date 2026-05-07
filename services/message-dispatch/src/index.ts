import Fastify from "fastify";

/**
 * Approved-draft dispatch + OutreachAttempt logging — implement channels without touching message-gen.
 */

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "message-dispatch" }));
  const port = Number(process.env.PORT ?? 3050);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
