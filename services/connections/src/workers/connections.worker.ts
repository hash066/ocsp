import { createRequire } from "node:module";
import { Worker } from "bullmq";
import { prisma } from "@oscp/db";
import { ConnectionsImportPayloadSchema, QUEUES } from "@oscp/queue";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest: number | null },
) => import("ioredis").Redis;

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

async function getOrCreateSelfPerson(userId: string) {
  const existing = await prisma.person.findFirst({
    where: { userId, metadata: { path: ["isSelf"], equals: true } },
  });
  if (existing) return existing;

  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  return prisma.person.create({
    data: {
      userId,
      name: profile?.displayName ?? "Me",
      email: profile?.email,
      metadata: { isSelf: true, source: "onboarding" },
    },
  });
}

new Worker(
  QUEUES.connectionsImport,
  async (job) => {
    const data = ConnectionsImportPayloadSchema.parse(job.data);
    const self = await getOrCreateSelfPerson(data.userId);

    for (const p of data.people) {
      const existing =
        p.linkedInUrl != null
          ? await prisma.person.findFirst({
              where: { userId: data.userId, linkedInUrl: p.linkedInUrl },
            })
          : p.email != null
            ? await prisma.person.findFirst({
                where: { userId: data.userId, email: p.email },
              })
            : null;

      if (existing) {
        const updated = await prisma.person.update({
          where: { id: existing.id },
          data: {
            name: p.name ?? existing.name,
            headline: p.headline ?? existing.headline,
            linkedInUrl: p.linkedInUrl ?? existing.linkedInUrl,
            email: p.email ?? existing.email,
            metadata: {
              ...(existing.metadata as Record<string, unknown>),
              ...(p.company ? { company: p.company } : {}),
              ...(p.position ? { position: p.position } : {}),
              ...(p.connectedOn ? { connectedOn: p.connectedOn } : {}),
              ...(p.source ? { source: p.source } : {}),
            },
          },
        });

        const edgeExists = await prisma.relationshipEdge.findFirst({
          where: {
            userId: data.userId,
            fromId: self.id,
            toId: updated.id,
            kind: "linkedin_connection",
          },
          select: { id: true },
        });
        if (!edgeExists) {
          await prisma.relationshipEdge
            .create({
              data: {
                userId: data.userId,
                fromId: self.id,
                toId: updated.id,
                kind: "linkedin_connection",
                confidence: 1,
                provenance: [
                  {
                    source: p.source ?? "connections.import",
                    connectedOn: p.connectedOn,
                    ts: new Date().toISOString(),
                  },
                ],
              },
            })
            .catch(() => undefined);
        }
        continue;
      }

      const created = await prisma.person.create({
        data: {
          userId: data.userId,
          name: p.name,
          email: p.email,
          linkedInUrl: p.linkedInUrl,
          headline: p.headline,
          metadata: {
            ...(p.company ? { company: p.company } : {}),
            ...(p.position ? { position: p.position } : {}),
            ...(p.connectedOn ? { connectedOn: p.connectedOn } : {}),
            ...(p.source ? { source: p.source } : {}),
          },
        },
      });

      await prisma.relationshipEdge
        .create({
          data: {
            userId: data.userId,
            fromId: self.id,
            toId: created.id,
            kind: "linkedin_connection",
            confidence: 1,
            provenance: [
              {
                source: p.source ?? "connections.import",
                connectedOn: p.connectedOn,
                ts: new Date().toISOString(),
              },
            ],
          },
        })
        .catch(() => undefined);
    }
  },
  { connection },
);

console.info("[connections-worker] subscribed:", QUEUES.connectionsImport);
