import Fastify from "fastify";

/**
 * Intent service — normalization, embeddings, intent.md artifact (see repo-structure.md).
 * Wire queue consumers when onboarding emits intent.created; onboarding itself stays deferred.
 */

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "intent" }));
  const port = Number(process.env.PORT ?? 3030);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
