import type { FastifyInstance } from "fastify";
import type { Queue } from "bullmq";
import { OpportunityPipelineJobSchema } from "@oscp/queue";

export async function registerOpportunityRoutes(app: FastifyInstance, pipelineQueue: Queue) {
  app.post("/opportunities/pipeline", async (request, reply) => {
    const parsed = OpportunityPipelineJobSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send(parsed.error.flatten());
    }

    await pipelineQueue.add("run", parsed.data, {
      attempts: 5,
      backoff: { type: "exponential", delay: 3000 },
      removeOnComplete: 200,
      removeOnFail: 500,
    });

    return { ok: true, queued: true };
  });

  app.get("/opportunities", async (_request, reply) => {
    const { prisma } = await import("@oscp/db");
    const rows = await prisma.opportunity.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { extraction: true },
    });
    return reply.send(rows);
  });

  app.get("/health", async () => ({ ok: true, service: "opportunity" }));
}
