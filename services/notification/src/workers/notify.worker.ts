import { createRequire } from "node:module";
import { Worker } from "bullmq";
import { createLogger } from "@oscp/utils";
import { NotificationSendPayloadSchema, QUEUES } from "@oscp/queue";

const log = createLogger("notification-worker");

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest: number | null },
) => import("ioredis").Redis;

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

new Worker(
  QUEUES.NOTIFICATION_SEND,
  async (job) => {
    const data = NotificationSendPayloadSchema.parse(job.data);
    log.info(
      JSON.stringify({
        event: "notification.send",
        jobId: job.id,
        userId: data.userId,
        type: data.type,
        payload: data.payload ?? {},
        ts: new Date().toISOString(),
      }),
    );
  },
  { connection },
);

console.info("[notification-worker] subscribed:", QUEUES.NOTIFICATION_SEND);
