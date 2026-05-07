import { Worker, Job } from 'bullmq';
import { redisConnection, emitPlanCreated } from '../lib/queue';
import { processOpportunityMatch } from '../orchestration/workflow';

export const startOpportunityWorker = () => {
  const worker = new Worker(
    'opportunity.matched',
    async (job: Job) => {
      console.log(`[Worker] Processing job ${job.id} for opportunity.matched`);
      
      const payload = job.data;

      // 1. Initialize OpenClaw workflow via Primary Strategy Claw
      let resultContext;
      try {
        resultContext = await processOpportunityMatch({
          opportunity: { id: payload.opportunityId, type: payload.opportunityType, ...payload.opportunityData },
          user: { id: payload.userId, ...payload.userData },
          graph: payload.graphData || {}
        });
      } catch (err: any) {
        console.error(`[Worker] FATAL: Primary Claw workflow failed completely for job ${job.id}`, err);
        throw err; // Trigger BullMQ retry
      }

      // 2. Format final payload to emit
      const outputPayload = {
        userId: payload.userId,
        opportunityId: payload.opportunityId,
        strategy: resultContext.results['tactic']?.strategy || {},
        actionPlan: resultContext.plan || [],
        reasoningTraces: resultContext.traces
      };

      // 3. Emit plan.created
      await emitPlanCreated(outputPayload);
      console.log(`[Worker] Successfully generated and emitted plan.created for job ${job.id}`);
      
      return { success: true, workflowId: resultContext.workflowId };
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed after retries:`, err);
  });

  worker.on('error', err => {
    console.error('[Worker] Background error:', err);
  });

  console.log('[Worker] Listening for opportunity.matched events...');
  return worker;
};
