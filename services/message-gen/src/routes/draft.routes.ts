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
    const { draftId, channel, recipientId } = DraftApprovedPayloadSchema.parse(request.body);

    await prisma.draft.update({
      where: { id: draftId },
      data: { status: "approved" },
    });

    await dispatchQueue.add("dispatch", { draftId, channel, recipientId });

    return { success: true, message: "Draft approved and dispatched" };
  });
}
