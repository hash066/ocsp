import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { Queue } from "bullmq";
import { z } from "zod";
import type { Prisma } from "@oscp/db";
import { prisma } from "@oscp/db";
import { QUEUES, ConnectionsImportPayloadSchema, IntentCreatedPayloadSchema } from "@oscp/queue";
import { enrichGitHubPublicAssets } from "./lib/github-public.js";
import { extractResumeText } from "./lib/resume.js";
import { registerOAuthRoutes } from "./routes/oauth.routes.js";
import {
  extractConnectionsCsvFromLinkedInZip,
  parseLinkedInConnectionsCsv,
  toDisplayName,
} from "./lib/linkedin-export.js";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

const emptyToUndef = (s: string | undefined) => {
  const t = s?.trim();
  return t ? t : undefined;
};

const OnboardBodySchema = z
  .object({
    email: z.string().email(),
    displayName: z.string().optional(),
    rawIntent: z.string().optional(),
    linkedinUrl: z.string().optional(),
    githubUrl: z.string().optional(),
    xUrlOrHandle: z.string().optional(),
    website: z.string().optional(),
    otherSocials: z.string().optional(),
    /** Pasted resume / CV text (optional if uploading a file instead) */
    resumeText: z.string().optional(),
    socials: z.record(z.unknown()).optional(),
    resumeMeta: z.record(z.unknown()).optional(),
  })
  .superRefine((data, ctx) => {
    const hasProfile = !!(
      emptyToUndef(data.linkedinUrl) ||
      emptyToUndef(data.githubUrl) ||
      emptyToUndef(data.xUrlOrHandle) ||
      emptyToUndef(data.website) ||
      emptyToUndef(data.otherSocials)
    );
    const hasIntent = !!(data.rawIntent?.trim());
    const hasResume = !!(data.resumeText?.trim());
    if (!hasProfile && !hasIntent && !hasResume) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Add at least one profile link, your goals, or resume text / resume file (.pdf .txt).",
      });
    }
  });

type OnboardBody = z.infer<typeof OnboardBodySchema>;

function buildSocialsJson(body: OnboardBody): Record<string, unknown> {
  const fromForm: Record<string, unknown> = {
    ...(emptyToUndef(body.linkedinUrl) ? { linkedin: { url: body.linkedinUrl!.trim() } } : {}),
    ...(emptyToUndef(body.githubUrl) ? { github: { profileOrUrl: body.githubUrl!.trim() } } : {}),
    ...(emptyToUndef(body.xUrlOrHandle) ? { x: { profileOrHandle: body.xUrlOrHandle!.trim() } } : {}),
    ...(emptyToUndef(body.website) ? { website: body.website!.trim() } : {}),
    ...(emptyToUndef(body.otherSocials)
      ? { other: { notes: body.otherSocials!.trim() } }
      : {}),
  };
  const merged: Record<string, unknown> = { ...(body.socials ?? {}), ...fromForm };
  const prevIngestion =
    merged.ingestion && typeof merged.ingestion === "object" && merged.ingestion !== null
      ? (merged.ingestion as Record<string, unknown>)
      : {};
  merged.ingestion = {
    ...prevIngestion,
    githubOAuth:
      "Connect GitHub after submit to ingest repo assets with private repos when repo scope is granted.",
    linkedInConnections:
      "Upload the LinkedIn data export ZIP to ingest your 1st-degree connections (Connections.csv).",
    xGraph: "X social graph APIs are restricted; profile/handle is stored for context / future sync.",
  };
  return merged;
}

function buildRawIntentText(body: OnboardBody, resumeSnippet?: string): string {
  const chunks: string[] = [];
  if (body.rawIntent?.trim()) chunks.push(`Goals:\n${body.rawIntent.trim()}`);
  const lines: string[] = [];
  if (emptyToUndef(body.linkedinUrl)) lines.push(`LinkedIn: ${body.linkedinUrl!.trim()}`);
  if (emptyToUndef(body.githubUrl)) lines.push(`GitHub: ${body.githubUrl!.trim()}`);
  if (emptyToUndef(body.xUrlOrHandle)) lines.push(`X: ${body.xUrlOrHandle!.trim()}`);
  if (emptyToUndef(body.website)) lines.push(`Website: ${body.website!.trim()}`);
  if (emptyToUndef(body.otherSocials)) lines.push(`Other socials / links:\n${body.otherSocials!.trim()}`);
  if (resumeSnippet?.trim()) {
    chunks.push(`Resume excerpt (trimmed):\n${resumeSnippet.trim().slice(0, 3500)}${resumeSnippet.length > 3500 ? "…" : ""}`);
  }
  if (lines.length) chunks.push(`Profiles to use for context and future sync:\n${lines.join("\n")}`);
  const text = chunks.join("\n\n");
  return text || "Onboarding — no text provided.";
}

async function parseMultipartIntoBody(req: Fastify.FastifyRequest): Promise<{
  body: OnboardBody;
  resumeFile?: { buf: Buffer; mime: string; filename: string };
  linkedInZip?: { buf: Buffer; mime: string; filename: string };
}> {
  if (typeof req.parts !== "function") {
    throw new Error("multipart not configured");
  }

  const fields: Record<string, string> = {};
  let resumeFile: { buf: Buffer; mime: string; filename: string } | undefined;
  let linkedInZip: { buf: Buffer; mime: string; filename: string } | undefined;

  for await (const part of req.parts()) {
    if (part.type === "file" && part.fieldname === "resumeFile") {
      const buf = await part.toBuffer();
      resumeFile = {
        buf,
        mime: part.mimetype || "application/octet-stream",
        filename: part.filename || "resume.bin",
      };
    } else if (part.type === "file" && part.fieldname === "linkedInZip") {
      const buf = await part.toBuffer();
      linkedInZip = {
        buf,
        mime: part.mimetype || "application/octet-stream",
        filename: part.filename || "linkedin.zip",
      };
    } else if (part.type === "field" && part.fieldname) {
      fields[part.fieldname] = String(part.value ?? "");
    }
  }

  let textFromFile = "";
  if (resumeFile?.buf.length) {
    textFromFile = await extractResumeText(resumeFile.buf, resumeFile.mime, resumeFile.filename);
  }

  const pasted = emptyToUndef(fields.resumeText);
  const resumeMerged = [pasted, textFromFile].filter(Boolean).join("\n\n").trim();

  const parsed = OnboardBodySchema.safeParse({
    email: emptyToUndef(fields.email),
    displayName: emptyToUndef(fields.displayName),
    rawIntent: emptyToUndef(fields.rawIntent),
    linkedinUrl: emptyToUndef(fields.linkedinUrl),
    githubUrl: emptyToUndef(fields.githubUrl),
    xUrlOrHandle: emptyToUndef(fields.xUrlOrHandle),
    website: emptyToUndef(fields.website),
    otherSocials: emptyToUndef(fields.otherSocials),
    ...(resumeMerged ? { resumeText: resumeMerged } : {}),
  });

  if (!parsed.success) {
    throw parsed.error;
  }

  return {
    body: parsed.data,
    ...(resumeFile?.buf.length
      ? { resumeFile: { buf: resumeFile.buf, mime: resumeFile.mime, filename: resumeFile.filename } }
      : {}),
    ...(linkedInZip?.buf.length
      ? { linkedInZip: { buf: linkedInZip.buf, mime: linkedInZip.mime, filename: linkedInZip.filename } }
      : {}),
  };
}

async function main() {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const intentQueue = new Queue(QUEUES.INTENT_CREATED, { connection });
  const connectionsQueue = new Queue(QUEUES.connectionsImport, { connection });

  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ status: 'ok', service: 'onboarding', port: Number(process.env.PORT ?? 3060), timestamp: new Date().toISOString() }));
  // LinkedIn exports can be large; allow bigger uploads in dev.
  await app.register(multipart, { limits: { fileSize: 80 * 1024 * 1024 } });
  await registerOAuthRoutes(app);

  function apiOpportunity(): string {
    return process.env.OSCP_API_OPPORTUNITY?.trim() ?? "http://127.0.0.1:3010";
  }
  function apiConnections(): string {
    return process.env.OSCP_API_CONNECTIONS?.trim() ?? "http://127.0.0.1:3020";
  }
  function apiMessageGen(): string {
    return process.env.OSCP_API_MESSAGE_GEN?.trim() ?? "http://127.0.0.1:3011";
  }
  function apiDispatch(): string {
    return process.env.OSCP_DISPATCH_URL?.trim() ?? "http://127.0.0.1:3050";
  }

  // Serve UI assets under /ui/*
  await app.register(fastifyStatic, {
    root: path.join(__dirname, "..", "public"),
    prefix: "/ui/",
    // We want reply.sendFile() available for HTML pages like /dashboard
    decorateReply: true,
    // Dev UX: avoid stale UI assets during rapid iteration
    setHeaders(res) {
      res.setHeader("Cache-Control", "no-store");
    },
  });

  // Same-origin proxies for the UI (no CORS in browser)
  app.get("/api/opportunities", async (request, reply) => {
    const qs = new URLSearchParams(request.query as Record<string, string>).toString();
    const url = `${apiOpportunity()}/opportunities${qs ? `?${qs}` : ""}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.post<{ Params: { opportunityId: string } }>(
    "/api/opportunities/:opportunityId/run-strategy",
    async (request, reply) => {
      const url = `${apiOpportunity()}/opportunities/${request.params.opportunityId}/run-strategy`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request.body ?? {}),
      });
      reply.code(res.status);
      const ct = res.headers.get("content-type");
      if (ct) reply.header("content-type", ct);
      return reply.send(await res.text());
    },
  );

    return reply.send(await res.text());
  });

  app.get("/api/telemetry", async (request, reply) => {
    const userId = (request.query as any).userId;
    if (!userId) return reply.code(400).send({ error: "userId required" });

    const usage = await prisma.llmUsage.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    const stats = await prisma.llmUsage.aggregate({
      where: { userId },
      _sum: {
        totalTokens: true,
        cost: true
      },
      _count: true
    });

    return reply.send({
      usage,
      summary: {
        totalTokens: stats._sum.totalTokens || 0,
        totalCost: stats._sum.cost || 0,
        totalCalls: stats._count || 0
      }
    });
  });

  app.get<{ Params: { userId: string } }>("/api/drafts/:userId", async (request, reply) => {
    const url = `${apiMessageGen()}/v1/drafts/by-user/${encodeURIComponent(request.params.userId)}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.post("/api/drafts/approve", async (request, reply) => {
    const url = `${apiMessageGen()}/v1/approve`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request.body ?? {}),
    });
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.get("/api/outreach/attempts", async (request, reply) => {
    const qs = new URLSearchParams(request.query as Record<string, string>).toString();
    const url = `${apiDispatch().replace(/\/$/, "")}/outreach/attempts${qs ? `?${qs}` : ""}`;
    const res = await fetch(url);
    reply.code(res.status);
    const ct = res.headers.get("content-type");
    if (ct) reply.header("content-type", ct);
    return reply.send(await res.text());
  });

  app.get("/health", async () => ({
    ok: true,
    service: "onboarding",
    ui: { dashboard: "http://localhost:3060/dashboard" },
    proxies: {
      opportunity: apiOpportunity(),
      connections: apiConnections(),
      messageGen: apiMessageGen(),
    },
  }));

  app.get("/", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
    return reply.type("text/html").sendFile("app.html");
  });

  app.get("/dashboard", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
    return reply.type("text/html").sendFile("app.html");
  });

  app.post("/onboard", async (req, reply) => {
    let body: OnboardBody;
    let resumeFileMeta: { name: string; mime: string; bytes: number } | undefined;
    let linkedInZipMeta: { name: string; mime: string; bytes: number } | undefined;
    let linkedInZipBuf: Buffer | undefined;

    try {
      const contentType = req.headers["content-type"] ?? "";
      if (contentType.includes("multipart/form-data")) {
        const parsed = await parseMultipartIntoBody(req);
        body = parsed.body;
        if (parsed.resumeFile) {
          resumeFileMeta = {
            name: parsed.resumeFile.filename,
            mime: parsed.resumeFile.mime,
            bytes: parsed.resumeFile.buf.length,
          };
        }
        if (parsed.linkedInZip) {
          linkedInZipMeta = {
            name: parsed.linkedInZip.filename,
            mime: parsed.linkedInZip.mime,
            bytes: parsed.linkedInZip.buf.length,
          };
          linkedInZipBuf = parsed.linkedInZip.buf;
        }
      } else {
        body = OnboardBodySchema.parse(req.body);
      }
    } catch (e) {
      // UX: validation errors should be 400, not 500.
      const msg = e instanceof Error ? e.message : String(e);
      return reply.status(400).send({ error: "Invalid onboarding payload", details: msg });
    }

    const userId = randomUUID();
    const socialsMerged = buildSocialsJson(body);

    const resumeChunk = body.resumeText?.trim() ?? "";
    const resumeMetaMerged: Record<string, unknown> = {
      ...(typeof body.resumeMeta === "object" && body.resumeMeta ? body.resumeMeta : {}),
      ...(resumeChunk ? { pastedOrExtractedText: resumeChunk.slice(0, 50_000) } : {}),
      ...(resumeFileMeta
        ? {
            uploadedFile: {
              name: resumeFileMeta.name,
              mime: resumeFileMeta.mime,
              bytes: resumeFileMeta.bytes,
              uploadedAt: new Date().toISOString(),
            },
          }
        : {}),
    };

    const rawIntentCombined = buildRawIntentText(body, resumeChunk);

    await prisma.userProfile.create({
      data: {
        userId,
        email: body.email,
        displayName: body.displayName,
        consentAt: new Date(),
        socials: socialsMerged as Prisma.InputJsonValue,
        resumeMeta: resumeMetaMerged as Prisma.InputJsonValue,
        assetVaultRefs: [],
      },
    });

    // Optional: ingest LinkedIn connections from export ZIP into the connections.import queue
    let linkedInConnectionsQueued: number | undefined;
    if (linkedInZipBuf?.length) {
      try {
        const csv = extractConnectionsCsvFromLinkedInZip(linkedInZipBuf);
        const rows = parseLinkedInConnectionsCsv(csv);
        const people = rows.map((r) => ({
          name: toDisplayName(r),
          email: r.emailAddress,
          linkedInUrl: r.profileUrl,
          company: r.company,
          position: r.position,
          connectedOn: r.connectedOn,
          source: "linkedin_export_zip",
        }));
        const payload = ConnectionsImportPayloadSchema.parse({ userId, people });
        await connectionsQueue.add("connections.import.linkedin_zip", payload);
        linkedInConnectionsQueued = people.length;
      } catch (e) {
        app.log.error(
          { err: e instanceof Error ? e.message : String(e), userId },
          "LinkedIn ZIP import failed",
        );
      }
    }

    void enrichGitHubPublicAssets(userId, body.githubUrl ?? "")
      .then((r) => app.log.info({ githubEnrichment: r, userId }, "GitHub ingest done"))
      .catch((e) =>
        app.log.error(
          {
            err: e instanceof Error ? e.message : String(e),
            stack: e instanceof Error ? e.stack : undefined,
            userId,
            githubUrl: body.githubUrl ?? "",
          },
          "GitHub ingest failed",
        ),
      );

    const intent = await prisma.intent.create({
      data: {
        userId,
        rawText: rawIntentCombined,
      },
    });

    const payload = IntentCreatedPayloadSchema.parse({
      intentId: intent.id,
      userId,
      rawText: rawIntentCombined,
    });

    await intentQueue.add("intent.created", payload);

    // --- Programmatic OpenClaw Integration ---
    try {
      const { OpenClawClient } = await import("@oscp/utils");
      const oc = new OpenClawClient();
      await oc.syncMemory(`user_intent_${userId}`, {
        userId,
        intent: rawIntentCombined,
        timestamp: new Date().toISOString()
      });
      await oc.notify(`🦞 New user onboarded: ${userId}. Networking strategy engine is now warming up for intent: "${rawIntentCombined.slice(0, 50)}..."`);
    } catch {
      // Background task, don't block onboarding
    }
    // ------------------------------------------

    const dispatchBase = process.env.OSCP_DISPATCH_URL?.trim() ?? "http://localhost:3050";
    let dashboardUrl = `http://localhost:3060/dashboard?userId=${encodeURIComponent(userId)}`;
    try {
      const du = new URL(process.env.OSCP_DASHBOARD_URL?.trim() ?? "http://localhost:3060/dashboard");
      du.searchParams.set("userId", userId);
      dashboardUrl = du.toString();
    } catch {
      /* keep default */
    }
    const connectUrls = {
      gmail: `${dispatchBase.replace(/\/$/, "")}/oauth/gmail/start?userId=${encodeURIComponent(userId)}`,
      github: `/oauth/github/start?userId=${encodeURIComponent(userId)}`,
      dashboard: dashboardUrl,
    };

    return reply.code(201).send({
      userId,
      intentId: intent.id,
      queued: QUEUES.INTENT_CREATED,
      profilesStored: Object.keys(socialsMerged).filter((k) => k !== "ingestion"),
      githubEnrichment: "queued_background_public_plus_oauth_optional",
      resumeStored: !!(resumeChunk || resumeFileMeta),
      connectUrls,
      linkedInZipStored: !!linkedInZipMeta,
      linkedInConnectionsQueued,
      pipelineHint:
        "intent worker tags intent + chains opportunity scrape (unless OSCP_CHAIN_OPPORTUNITY=false) → strategy/message-gen when those workers run",
    });
  });

  const port = Number(process.env.PORT ?? 3060);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
