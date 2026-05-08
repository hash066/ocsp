import Fastify from "fastify";
import { z } from "zod";
import type { Prisma } from "@oscp/db";
import { prisma } from "@oscp/db";

const CreatePatternSchema = z.object({
  situation: z.string().min(1),
  tactic: z.string().min(1),
  steps: z.array(z.unknown()).optional(),
  examples: z.array(z.unknown()).optional(),
  tags: z.array(z.string()).optional(),
  sourceUrl: z.string().optional(),
  dedupeKey: z.string().optional(),
});

async function main() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({ ok: true, service: "strategy-db" }));

  app.get("/patterns", async (request) => {
    const q = z
      .object({
        q: z.string().optional(),
        limit: z.coerce.number().min(1).max(100).optional(),
      })
      .parse(request.query);

    const limit = q.limit ?? 20;
    const term = q.q?.trim();

    const rows = await prisma.strategyPattern.findMany({
      where: term
        ? {
            OR: [
              { situation: { contains: term, mode: "insensitive" } },
              { tactic: { contains: term, mode: "insensitive" } },
              { tags: { hasSome: [term] } },
            ],
          }
        : undefined,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    return { patterns: rows };
  });

  app.post("/patterns", async (request, reply) => {
    const body = CreatePatternSchema.parse(request.body);
    const row = await prisma.strategyPattern.create({
      data: {
        situation: body.situation,
        tactic: body.tactic,
        steps: (body.steps ?? []) as Prisma.InputJsonValue,
        examples: (body.examples ?? []) as Prisma.InputJsonValue,
        tags: body.tags ?? [],
        sourceUrl: body.sourceUrl,
        dedupeKey: body.dedupeKey,
      },
    });
    return reply.code(201).send(row);
  });

  const port = Number(process.env.PORT ?? 3070);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
