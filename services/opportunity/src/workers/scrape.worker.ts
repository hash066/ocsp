import { createRequire } from "node:module";
import { Worker } from "bullmq";
import { QUEUES, OpportunityPipelineJobSchema } from "@oscp/queue";
import { runOpportunityPipeline } from "../pipelines/openclaw.pipeline.js";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

new Worker(
  QUEUES.opportunityPipeline,
  async (job) => {
    const parsed = OpportunityPipelineJobSchema.parse(job.data);
    return runOpportunityPipeline(parsed);
  },
  { connection },
);

console.info("[opportunity-worker] subscribed to queue:", QUEUES.opportunityPipeline);
