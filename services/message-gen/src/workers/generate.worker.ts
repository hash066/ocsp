import { Worker, Queue } from 'bullmq';
import { QUEUES } from '@repo/queue/src/queues';
import { PlanCreatedPayload, DraftReadyPayload } from '@repo/queue/src/jobs/message.jobs';
import { AssetRetrievalService } from '../services/asset-retrieval.service';
import { DraftService } from '../services/draft.service';
import { QualityService } from '../services/quality.service';
import { prisma } from '@repo/db';

const assetRetrieval = new AssetRetrievalService();
const draftService = new DraftService();
const qualityService = new QualityService();

export function startGenerateWorker() {
  const connection = { 
    host: process.env.REDIS_HOST || 'localhost', 
    port: Number(process.env.REDIS_PORT) || 6379 
  };

  const draftReadyQueue = new Queue<DraftReadyPayload>(QUEUES.DRAFT_READY, { connection });

  const worker = new Worker<PlanCreatedPayload>(QUEUES.PLAN_CREATED, async job => {
    const { userId, planId, tacticId, targetPersona, opportunityId, targetPostUrl } = job.data;
    
    let techStack: string[] = [];
    if (opportunityId) {
      const opp = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
      if (opp && (opp as any).tags) {
        techStack = (opp as any).tags || [];
      }
    }

    const asset = await assetRetrieval.getRelevantAssets(userId, techStack, targetPersona);
    
    const context = {
      targetPersona,
      tacticId,
      targetPostUrl,
      asset
    };

    let drafts = await draftService.generateDrafts(context);
    drafts = qualityService.processDrafts(drafts);

    const newDraft = await prisma.draft.create({
      data: {
        userId,
        planId,
        status: 'pending',
        variants: {
          create: drafts.map(v => ({
            style: v.style,
            content: v.content,
            rationale: v.rationale,
            sequenceStep: v.sequenceStep,
            confidenceScore: v.confidenceScore
          }))
        }
      },
      include: { variants: true }
    });

    const dbVariants = newDraft.variants.map((v: any) => ({
      id: v.id,
      style: v.style,
      content: v.content,
      rationale: v.rationale,
      sequenceStep: v.sequenceStep,
      confidenceScore: v.confidenceScore
    }));

    await draftReadyQueue.add('ready', { userId, draftId: newDraft.id, variants: dbVariants });

  }, { connection });

  worker.on('completed', job => console.log(`Job ${job.id} completed.`));
  worker.on('failed', (job, err) => console.log(`Job ${job?.id} failed with ${err.message}`));
}
