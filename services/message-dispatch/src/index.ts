import Fastify from "fastify";
import { registerGmailOAuthRoutes } from "./routes/gmail-oauth.routes.js";

async function main() {
  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "message-dispatch" }));
  await registerGmailOAuthRoutes(app);

  const port = Number(process.env.PORT ?? 3050);
  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`message-dispatch HTTP (OAuth) listening on ${port}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
