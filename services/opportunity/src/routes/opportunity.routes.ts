import type { FastifyInstance } from "fastify";
import type { Queue } from "bullmq";
import type { Prisma } from "@oscp/db";
import { z } from "zod";
import { OpportunityPipelineJobSchema, QUEUES } from "@oscp/queue";
import { buildOpportunityMatchedJobData } from "../lib/matched-job.js";

const RunStrategyBodySchema = z.object({
  userId: z.string().min(1),
  graphData: z.record(z.unknown()).optional(),
});

export async function registerOpportunityRoutes(
  app: FastifyInstance,
  pipelineQueue: Queue,
  matchedQueue: Queue,
) {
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

  /** Enqueues strategy-engine (OpenClaw) on `opportunity.matched` → then `plan.created` → message-gen. */
  app.post<{ Params: { opportunityId: string } }>(
    "/opportunities/:opportunityId/run-strategy",
    async (request, reply) => {
      const { opportunityId } = request.params;
      const body = RunStrategyBodySchema.parse(request.body);

      let payload;
      try {
        payload = await buildOpportunityMatchedJobData(
          opportunityId,
          body.userId,
          body.graphData ?? {},
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("not found")) {
          return reply.status(404).send({ error: msg });
        }
        throw e;
      }

      await matchedQueue.add("run-strategy", payload, {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      });

      return reply.code(202).send({
        ok: true,
        queued: QUEUES.OPPORTUNITY_MATCHED,
        opportunityId: payload.opportunityId,
        userId: body.userId,
      });
    },
  );

  app.get("/opportunities", async (request, reply) => {
    const { prisma } = await import("@oscp/db");
    const q = request.query as {
      userId?: string;
      excludeDemo?: string;
      hideErrors?: string;
      take?: string;
    };
    const takeN = Math.min(100, Math.max(1, Number(q.take ?? 50)));
    const where: Prisma.OpportunityWhereInput = {};
    const uid = q.userId?.trim();
    if (uid) where.userId = uid;

    const rows = await prisma.opportunity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: takeN * 3,
      include: { extraction: true },
    });

    const excludeDemo = q.excludeDemo !== "false";
    const hideErrors = q.hideErrors !== "false";

    let filtered = rows;
    if (excludeDemo) {
      filtered = filtered.filter((r) => {
        const m = r.metadata as Record<string, unknown> | null;
        return m?.demo !== true;
      });
    }
    if (hideErrors) {
      filtered = filtered.filter(
        (r) =>
          r.title !== "404" &&
          !(r.summary?.trim().startsWith("# 404") ?? false) &&
          !r.url.includes("demo.oscp.local"),
      );
    }
    return reply.send(filtered.slice(0, takeN));
  });

  app.get("/health", async () => ({ ok: true, service: "opportunity" }));
}
