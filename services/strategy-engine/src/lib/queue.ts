import { Queue } from "bullmq";
import type Redis from "ioredis";
import { QUEUES } from "@oscp/queue";
import type { PlanCreatedPayload } from "@oscp/queue";

// strategy-engine compiles as CommonJS — avoid import.meta (NodeNext-only patterns).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const IoRedis = require("ioredis") as typeof import("ioredis").default;

function createRedisConnection(): Redis {
  const url = process.env.REDIS_URL?.trim();
  if (url) {
    return new IoRedis(url, { maxRetriesPerRequest: null });
  }
  return new IoRedis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || "6379"),
    maxRetriesPerRequest: null,
  });
}

export const redisConnection = createRedisConnection();

export const planCreatedQueue = new Queue(QUEUES.PLAN_CREATED, {
  connection: redisConnection,
});

export async function emitPlanCreated(payload: PlanCreatedPayload): Promise<void> {
  await planCreatedQueue.add("plan_created_event", payload, {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
  });
}
