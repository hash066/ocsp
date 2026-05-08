import type { FastifyPluginAsync } from "fastify";
import { createRequire } from "node:module";
import { Queue } from "bullmq";
import { ConnectionsImportPayloadSchema, QUEUES } from "@oscp/queue";
import { parseLinkedInConnectionsCsv, toDisplayName } from "../lib/linkedin-csv.js";
import { z } from "zod";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest: number | null },
) => import("ioredis").Redis;

export const importRoutes: FastifyPluginAsync = async (fastify) => {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const queue = new Queue(QUEUES.connectionsImport, { connection });

  fastify.post("/import", async (request, reply) => {
    const body = ConnectionsImportPayloadSchema.parse(request.body);
    await queue.add("connections.import", body);
    return reply.code(202).send({ ok: true, queued: body.people.length });
  });

  /**
   * LinkedIn connections CSV import.
   *
   * Expected: multipart/form-data with `file` field containing the CSV and a `userId` field.
   * This is the user-driven, compliant way to ingest 1st-degree connections without scraping.
   */
  fastify.post("/import/linkedin-csv", async (request, reply) => {
    // fastify-multipart decorates request with parts()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const reqAny = request as any;
    if (typeof reqAny.parts !== "function") {
      return reply.status(500).send({ error: "multipart not configured" });
    }

    let userId: string | undefined;
    let csv: string | undefined;

    for await (const part of reqAny.parts()) {
      if (part.type === "file" && part.fieldname === "file") {
        csv = await part.value.toString();
      } else if (part.type === "field" && part.fieldname === "userId") {
        userId = String(part.value);
      }
    }

    const parsed = z.object({ userId: z.string().min(1), csv: z.string().min(1) }).parse({
      userId,
      csv,
    });

    const rows = parseLinkedInConnectionsCsv(parsed.csv);
    const people = rows.map((r) => ({
      name: toDisplayName(r),
      email: r.emailAddress,
      linkedInUrl: r.profileUrl,
      company: r.company,
      position: r.position,
      connectedOn: r.connectedOn,
      source: "linkedin_connections_csv",
    }));

    const payload = ConnectionsImportPayloadSchema.parse({ userId: parsed.userId, people });
    await queue.add("connections.import.linkedin_csv", payload);
    return reply.code(202).send({ ok: true, queued: people.length });
  });
};
