import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function apiOpportunity(): string {
  return process.env.OSCP_API_OPPORTUNITY?.trim() ?? "http://127.0.0.1:3010";
}
function apiConnections(): string {
  return process.env.OSCP_API_CONNECTIONS?.trim() ?? "http://127.0.0.1:3020";
}
function apiMessageGen(): string {
  return process.env.OSCP_API_MESSAGE_GEN?.trim() ?? "http://127.0.0.1:3011";
}

async function main() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({
    ok: true,
    service: "dashboard",
    proxies: {
      opportunity: apiOpportunity(),
      connections: apiConnections(),
      messageGen: apiMessageGen(),
    },
  }));

  app.get("/api/opportunities", async (request, reply) => {
    const qs = new URLSearchParams(request.query as Record<string, string>).toString();
    const url = `${apiOpportunity()}/opportunities${qs ? `?${qs}` : ""}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.post<{ Params: { opportunityId: string } }>(
    "/api/opportunities/:opportunityId/run-strategy",
    async (request, reply) => {
      const url = `${apiOpportunity()}/opportunities/${request.params.opportunityId}/run-strategy`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request.body ?? {}),
      });
      reply.code(res.status);
      const ct = res.headers.get("content-type");
      if (ct) reply.header("content-type", ct);
      return reply.send(await res.text());
    },
  );

  app.get("/api/people", async (request, reply) => {
    const qs = new URLSearchParams(request.query as Record<string, string>).toString();
    const url = `${apiConnections()}/connections/people${qs ? `?${qs}` : ""}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.get<{ Params: { userId: string } }>("/api/drafts/:userId", async (request, reply) => {
    const url = `${apiMessageGen()}/v1/drafts/by-user/${encodeURIComponent(request.params.userId)}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  await app.register(fastifyStatic, {
    root: path.join(__dirname, "..", "public"),
    prefix: "/",
  });

  const port = Number(process.env.PORT ?? 3080);
  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`OSCP dashboard → http://localhost:${port}/index.html`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
