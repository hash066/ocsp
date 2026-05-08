import { createRequire } from "node:module";
import { Worker, Queue } from "bullmq";
import { prisma } from "@oscp/db";
import {
  QUEUES,
  PlanCreatedPayloadSchema,
  DraftReadyPayload,
} from "@oscp/queue";
import { AssetRetrievalService } from "../services/asset-retrieval.service.js";
import { DraftService } from "../services/draft.service.js";
import { QualityService } from "../services/quality.service.js";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

const assetRetrieval = new AssetRetrievalService();
const draftService = new DraftService();
const qualityService = new QualityService();

export function startGenerateWorker() {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

  const draftReadyQueue = new Queue<DraftReadyPayload>(QUEUES.DRAFT_READY, { connection });

  const worker = new Worker(
    QUEUES.PLAN_CREATED,
    async (job) => {
      const payload = PlanCreatedPayloadSchema.parse(job.data);
      const { userId, planId, tacticId, targetPersona, opportunityId, targetPostUrl } = payload;

      let techStack: string[] = [];
      let opportunitySummary: { title?: string; url?: string; summary?: string } | null = null;
      if (opportunityId) {
        const opp = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
        const meta = opp?.metadata as Record<string, unknown> | undefined;
        if (meta && Array.isArray(meta.tags)) {
          techStack = meta.tags as string[];
        }
        opportunitySummary = opp
          ? { title: opp.title, url: opp.url, summary: opp.summary ?? undefined }
          : null;
      }

      const asset = await assetRetrieval.getRelevantAssets(userId, techStack, targetPersona);

      const profile = await prisma.userProfile.findUnique({ where: { userId } });
      const resumeSnippet =
        profile?.resumeMeta && typeof profile.resumeMeta === "object"
          ? ((profile.resumeMeta as Record<string, unknown>).pastedOrExtractedText as string | undefined)
          : undefined;

      // A light-weight connections summary (from LinkedIn import) to help LLM write warmer hooks.
      const connections = await prisma.person.findMany({
        where: {
          userId,
          NOT: { metadata: { path: ["isSelf"], equals: true } },
        },
        take: 12,
        orderBy: { updatedAt: "desc" },
        select: {
          name: true,
          headline: true,
          linkedInUrl: true,
          metadata: true,
        },
      });

      const context = {
        targetPersona,
        tacticId,
        targetPostUrl,
        asset,
        resumeSnippet: resumeSnippet?.slice(0, 4000),
        opportunity: opportunitySummary,
        connections,
      };

      let drafts = await draftService.generateDrafts(context);
      drafts = qualityService.processDrafts(drafts);

      const newDraft = await prisma.draft.create({
        data: {
          userId,
          planId,
          status: "pending",
          variants: {
            create: drafts.map((v) => ({
              channel: v.channel ?? "email",
              style: v.style,
              subject: v.subject ?? undefined,
              content: v.content,
              rationale: v.rationale ?? undefined,
              sequenceStep: v.sequenceStep ?? 1,
              confidenceScore: v.confidenceScore ?? 0.5,
              recommended: v.recommended ?? false,
              metrics: {
                scoreBreakdown: v.scoreBreakdown ?? {},
                humanLikenessScore: v.humanLikenessScore ?? null,
              },
            })),
          },
        },
        include: { variants: true },
      });

      const dbVariants = newDraft.variants.map((v) => ({
        id: v.id,
        channel: (v as any).channel,
        style: v.style,
        subject: (v as any).subject,
        content: v.content,
        rationale: v.rationale,
        sequenceStep: v.sequenceStep,
        confidenceScore: v.confidenceScore,
        scoreBreakdown: (v as any).metrics?.scoreBreakdown ?? undefined,
        recommended: (v as any).recommended ?? false,
      }));

      await draftReadyQueue.add("ready", { userId, draftId: newDraft.id, variants: dbVariants });
    },
    { connection },
  );

  worker.on("completed", (job) => console.log(`Job ${job.id} completed.`));
  worker.on("failed", (job, err) => console.log(`Job ${job?.id} failed with ${err.message}`));
}
