import { createRequire } from "node:module";
import Fastify from "fastify";
import { Queue } from "bullmq";
import { QUEUES } from "@oscp/queue";
import { registerOpportunityRoutes } from "./routes/opportunity.routes.js";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

async function main() {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

  const pipelineQueue = new Queue(QUEUES.opportunityPipeline, { connection });
  const matchedQueue = new Queue(QUEUES.OPPORTUNITY_MATCHED, { connection });

  const port = Number(process.env.PORT ?? 3010);
  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ status: 'ok', service: 'opportunity', port, timestamp: new Date().toISOString() }));
  await registerOpportunityRoutes(app, pipelineQueue, matchedQueue);

  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`opportunity API listening on ${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
