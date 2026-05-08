import { createRequire } from "node:module";
import { Queue, Worker } from "bullmq";
import { prisma } from "@oscp/db";
import {
  QUEUES,
  IntentCreatedPayloadSchema,
  IntentNormalizedPayloadSchema,
  OpportunityPipelineJobSchema,
} from "@oscp/queue";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

function normalizeTags(raw: string): string[] {
  const words = raw
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return [...new Set(words)].slice(0, 40);
}

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

const normalizedQueue = new Queue(QUEUES.INTENT_NORMALIZED, { connection });
const pipelineQueue = new Queue(QUEUES.opportunityPipeline, { connection });

new Worker(
  QUEUES.INTENT_CREATED,
  async (job) => {
    const data = IntentCreatedPayloadSchema.parse(job.data);
    const tags = normalizeTags(data.rawText);
    const summaryMd = data.rawText.length > 2000 ? `${data.rawText.slice(0, 2000)}…` : data.rawText;

    await prisma.intent.update({
      where: { id: data.intentId },
      data: { tags, summaryMd },
    });

    const normalized = IntentNormalizedPayloadSchema.parse({
      intentId: data.intentId,
      userId: data.userId,
      tags,
    });

    await normalizedQueue.add("intent.normalized", normalized);

    /** Chain: normalized intent → opportunity scrape pipeline (same userId). Disable with OSCP_CHAIN_OPPORTUNITY=false */
    if (process.env.OSCP_CHAIN_OPPORTUNITY !== "false") {
      const seedQuery =
        tags.slice(0, 15).join(" ").trim() || data.rawText.slice(0, 280).trim();
      if (seedQuery) {
        const maxResults = Math.min(
          50,
          Math.max(1, Number(process.env.OSCP_PIPELINE_MAX_RESULTS ?? 5)),
        );
        const pipelineJob = OpportunityPipelineJobSchema.parse({
          seedQuery,
          maxResults,
          userId: data.userId,
        });
        await pipelineQueue.add("from-intent", pipelineJob, {
          attempts: 3,
          backoff: { type: "exponential", delay: 3000 },
        });
        console.info("[intent-worker] chained →", QUEUES.opportunityPipeline, seedQuery.slice(0, 80));
      }
    }
  },
  { connection },
);

console.info("[intent-worker] subscribed:", QUEUES.INTENT_CREATED);
