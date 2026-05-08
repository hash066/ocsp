import { createRequire } from "node:module";
import { Queue, Worker } from "bullmq";
import { QUEUES, OpportunityPipelineJobSchema } from "@oscp/queue";
import { buildOpportunityMatchedJobData } from "../lib/matched-job.js";
import { runOpportunityPipeline } from "../pipelines/openclaw.pipeline.js";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

const matchedQueue = new Queue(QUEUES.OPPORTUNITY_MATCHED, { connection });

new Worker(
  QUEUES.opportunityPipeline,
  async (job) => {
    const parsed = OpportunityPipelineJobSchema.parse(job.data);
    const result = await runOpportunityPipeline(parsed);

    const chainStrategy = process.env.OSCP_CHAIN_STRATEGY !== "false";
    const userId = parsed.userId;
    if (chainStrategy && userId && result.createdIds?.length) {
      const all = process.env.OSCP_STRATEGY_ALL_CREATED === "true";
      const ids = all ? result.createdIds : [result.createdIds[0]];
      for (const oid of ids) {
        try {
          const payload = await buildOpportunityMatchedJobData(oid, userId, {});
          await matchedQueue.add("auto-chain", payload, {
            attempts: 3,
            backoff: { type: "exponential", delay: 5000 },
          });
          console.info("[opportunity-worker] chained →", QUEUES.OPPORTUNITY_MATCHED, oid);
        } catch (e) {
          console.error("[opportunity-worker] auto-chain strategy failed", oid, e);
        }
      }
    }

    return result;
  },
  { connection },
);

console.info("[opportunity-worker] subscribed to queue:", QUEUES.opportunityPipeline);
