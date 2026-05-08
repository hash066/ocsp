import Fastify from "fastify";
import { importRoutes } from "./routes/import.routes.js";
import { peopleRoutes } from "./routes/people.routes.js";
import multipart from "@fastify/multipart";

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "connections" }));
  await app.register(multipart);
  await app.register(importRoutes, { prefix: "/connections" });
  await app.register(peopleRoutes, { prefix: "/connections" });
  const port = Number(process.env.PORT ?? 3020);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
