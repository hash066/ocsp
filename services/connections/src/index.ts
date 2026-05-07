import Fastify from "fastify";

/**
 * Connections service — Person + RelationshipEdge graph (see repo-structure.md).
 * Expand with CSV import workers + entity resolution without touching opportunity/.
 */

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "connections" }));
  const port = Number(process.env.PORT ?? 3020);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
