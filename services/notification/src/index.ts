import { createRequire } from "node:module";
import Fastify from "fastify";
import { Queue } from "bullmq";
import { NotificationSendPayloadSchema, QUEUES } from "@oscp/queue";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest: number | null },
) => import("ioredis").Redis;

async function main() {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const notifyQueue = new Queue(QUEUES.NOTIFICATION_SEND, { connection });

  const app = Fastify({ logger: true });
  app.get("/health", async () => ({ ok: true, service: "notification" }));

  app.post("/notify", async (request, reply) => {
    const body = NotificationSendPayloadSchema.parse(request.body);
    await notifyQueue.add("notification.send", body);
    return reply.code(202).send({ ok: true, queued: QUEUES.NOTIFICATION_SEND });
  });

  const port = Number(process.env.PORT ?? 3040);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
