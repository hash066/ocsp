import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@oscp/db";
import { z } from "zod";

export const peopleRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/people", async (request, reply) => {
    const q = z
      .object({
        userId: z.string().min(1),
        take: z.coerce.number().min(1).max(500).optional(),
      })
      .parse(request.query);

    const rows = await prisma.person.findMany({
      where: { userId: q.userId },
      orderBy: { updatedAt: "desc" },
      take: q.take ?? 200,
      select: {
        id: true,
        name: true,
        headline: true,
        linkedInUrl: true,
        email: true,
        metadata: true,
        updatedAt: true,
      },
    });

    return reply.send({ userId: q.userId, count: rows.length, people: rows });
  });
};
