import { createRequire } from "node:module";
import type { FastifyInstance } from "fastify";
import { Queue } from "bullmq";
import { prisma } from "@oscp/db";
import { DraftApprovedPayload, DraftApprovedPayloadSchema, QUEUES } from "@oscp/queue";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

export async function draftRoutes(fastify: FastifyInstance) {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const dispatchQueue = new Queue<DraftApprovedPayload>(QUEUES.DRAFT_APPROVED, { connection });

  fastify.get("/drafts/by-user/:userId", async (request) => {
    const { userId } = request.params as { userId: string };
    const drafts = await prisma.draft.findMany({
      where: { userId },
      include: { variants: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { userId, drafts };
  });

  fastify.get<{ Params: { planId: string } }>("/drafts/:planId", async (request) => {
    const { planId } = request.params;

    const drafts = await prisma.draft.findMany({
      where: { planId },
      include: { variants: true },
      orderBy: { createdAt: "desc" },
    });

    return { planId, drafts };
  });

  fastify.post("/approve", async (request, reply) => {
    const parsed = DraftApprovedPayloadSchema.parse(request.body);
    const { draftId, channel, recipientId, recipientEmail, subject, variantId, opportunityId } =
      parsed;

    const draft = await prisma.draft.findUnique({ where: { id: draftId }, select: { userId: true } });
    if (!draft) return reply.status(404).send({ error: "Draft not found" });

    await prisma.draft.update({
      where: { id: draftId },
      data: { status: "approved" },
    });

    // Create a tracking attempt immediately so UI can show timeline.
    const attempt = await prisma.outreachAttempt.create({
      data: {
        userId: draft.userId,
        opportunityId: opportunityId ?? null,
        channel,
        status: "approved",
        payload: {
          draftId,
          variantId: variantId ?? null,
          recipientId,
          recipientEmail: recipientEmail ?? null,
          subject: subject ?? null,
        },
      },
    });

    await dispatchQueue.add("dispatch", {
      draftId,
      channel,
      recipientId,
      recipientEmail,
      subject,
      variantId,
      attemptId: attempt.id,
      opportunityId,
    });

    return { success: true, attemptId: attempt.id, message: "Draft approved and queued" };
  });
}
