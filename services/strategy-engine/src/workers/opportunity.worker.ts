import type { Job } from "bullmq";
import { Worker } from "bullmq";
import { QUEUES } from "@oscp/queue";
import { emitPlanCreated, redisConnection } from "../lib/queue";
import { processOpportunityMatch } from "../orchestration/workflow";

export const startOpportunityWorker = () => {
  const worker = new Worker(
    QUEUES.OPPORTUNITY_MATCHED,
    async (job: Job) => {
      console.log(`[Worker] Processing job ${job.id} for ${QUEUES.OPPORTUNITY_MATCHED}`);

      const payload = job.data as {
        opportunityId: string;
        opportunityType: string;
        opportunityData: Record<string, unknown>;
        userId: string;
        userData: Record<string, unknown>;
        graphData?: Record<string, unknown>;
      };

      let resultContext;
      try {
        resultContext = await processOpportunityMatch({
          opportunity: {
            id: payload.opportunityId,
            type: payload.opportunityType,
            ...payload.opportunityData,
          },
          user: { id: payload.userId, ...payload.userData },
          graph: payload.graphData || {},
        });
      } catch (err: unknown) {
        console.error(`[Worker] FATAL: Primary Claw workflow failed for job ${job.id}`, err);
        throw err;
      }

      const tactic = resultContext.results["tactic"] as { strategy?: string } | undefined;
      const tacticId = String(tactic?.strategy ?? "generic_outreach");

      const opp = resultContext.opportunityData as { targetPersona?: { type?: string } } | undefined;
      const targetPersona =
        opp?.targetPersona?.type ??
        (payload.opportunityData?.targetPersona as { type?: string } | undefined)?.type ??
        "builder";

      const targetPostUrl =
        typeof payload.opportunityData?.targetPostUrl === "string"
          ? payload.opportunityData.targetPostUrl
          : undefined;

      await emitPlanCreated({
        userId: payload.userId,
        planId: resultContext.workflowId,
        tacticId,
        targetPersona,
        opportunityId: payload.opportunityId,
        ...(targetPostUrl ? { targetPostUrl } : {}),
      });

      console.log(`[Worker] Emitted ${QUEUES.PLAN_CREATED} for job ${job.id}`);
      return { success: true, workflowId: resultContext.workflowId };
    },
    {
      connection: redisConnection,
      concurrency: 5,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed after retries:`, err);
  });

  worker.on("error", (err) => {
    console.error("[Worker] Background error:", err);
  });

  console.log(`[Worker] Listening on ${QUEUES.OPPORTUNITY_MATCHED} → ${QUEUES.PLAN_CREATED}`);
  return worker;
};
