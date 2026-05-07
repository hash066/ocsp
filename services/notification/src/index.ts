import Fastify from "fastify";

/**
 * Notification router + in-app chat/command routes — expand with BullMQ consumer on notification.outbox.
 */

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "notification" }));
  const port = Number(process.env.PORT ?? 3040);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
