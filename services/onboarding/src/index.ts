import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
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
  await app.register(multipart, { limits: { fileSize: 8 * 1024 * 1024 } });
  await registerOAuthRoutes(app);

  app.get("/health", async () => ({ ok: true, service: "onboarding" }));

  app.get("/", async (_req, reply) => {
    return reply.type("text/html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OSCP — Onboarding</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 560px; margin: 2rem auto; padding: 0 1rem; }
    label { display: block; margin-top: 1rem; font-weight: 600; }
    input, textarea { width: 100%; box-sizing: border-box; margin-top: 0.35rem; padding: 0.5rem; }
    button { margin-top: 1.25rem; padding: 0.6rem 1.2rem; cursor: pointer; }
    pre { background: #111; color: #eee; padding: 1rem; overflow: auto; font-size: 11px; border-radius: 6px; }
    .hint { color: #444; font-size: 0.88rem; line-height: 1.45; }
    .section { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #ddd; }
    h2 { font-size: 1.05rem; margin: 0; }
  </style>
</head>
<body>
  <h1>OSCP onboarding</h1>
  <p class="hint">We store profiles in <code>UserProfile.socials</code>, <strong>resume</strong> in <code>resumeMeta</code>, ingest <strong>public GitHub</strong> into <code>UserAsset</code>, and enqueue <strong>intent</strong> for downstream search.</p>

  <form id="form" enctype="multipart/form-data">
    <label>Email (required)<input type="email" name="email" placeholder="you@company.com" required /></label>
    <label>Display name (optional)<input type="text" name="displayName" placeholder="Alex" /></label>

    <div class="section">
      <h2>LinkedIn</h2>
      <p class="hint">For demo/compliance we ingest your 1st-degree network from the official LinkedIn export ZIP (it contains <strong>Connections.csv</strong>).</p>
      <label>LinkedIn profile URL (optional)<input type="url" name="linkedinUrl" placeholder="https://www.linkedin.com/in/you" /></label>
      <label>LinkedIn export ZIP (optional)<input type="file" name="linkedInZip" accept=".zip,application/zip,application/x-zip-compressed" /></label>
    </div>

    <div class="section">
      <h2>Other profiles</h2>
      <label>GitHub profile or username<input type="text" name="githubUrl" placeholder="https://github.com/you or your-username" /></label>
      <label>X (Twitter) profile or @handle<input type="text" name="xUrlOrHandle" placeholder="https://x.com/you or @you" /></label>
      <label>Personal site / portfolio<input type="url" name="website" placeholder="https://" /></label>
      <label>Other links<textarea name="otherSocials" rows="2" placeholder="Discord, Mastodon, …"></textarea></label>
    </div>

    <div class="section">
      <h2>Resume</h2>
      <p class="hint">Paste text and/or upload <strong>.pdf</strong> or <strong>.txt</strong>. Private GitHub repos are ingested after you <strong>Connect GitHub</strong> below (post-submit link).</p>
      <label>Resume — paste full text <textarea name="resumeText" rows="6" placeholder="Paste CV / resume…"></textarea></label>
      <label>Resume file (optional)<input type="file" name="resumeFile" accept=".pdf,.txt,.md,text/plain,application/pdf" /></label>
    </div>

    <div class="section">
      <h2>What you’re trying to do</h2>
      <label>Goals<textarea name="rawIntent" rows="4" placeholder="e.g. Find hackathons, warm intros…"></textarea></label>
    </div>

    <button type="submit">Submit onboarding</button>
  </form>
  <p id="status"></p>
  <div id="nextSteps" class="hint" hidden style="margin-top:1rem;line-height:1.6"></div>
  <pre id="out" hidden></pre>
  <script>
    const form = document.getElementById('form');
    const out = document.getElementById('out');
    const status = document.getElementById('status');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = 'Submitting…';
      out.hidden = true;
      const fd = new FormData(form);
      try {
        const res = await fetch('/onboard', { method: 'POST', body: fd });
        const json = await res.json().catch(() => ({}));
        out.textContent = JSON.stringify(json, null, 2);
        out.hidden = false;
        status.textContent = res.ok ? 'Saved.' : (json.message || JSON.stringify(json));
        const ns = document.getElementById('nextSteps');
        if (res.ok && json.userId && ns && json.connectUrls) {
          const u = json.connectUrls;
          ns.innerHTML = '<strong>Dashboard</strong> — <a href=\"' + (u.dashboard||'') + '\" target=\"_blank\" rel=\"noopener\">Open OSCP dashboard</a> (opportunities, connections, drafts).<br/><br/>'
            + '<strong>Authorize integrations</strong><br/>'
            + '• Gmail (send drafts): <a href=\"' + u.gmail + '\" target=\"_blank\" rel=\"noopener\">Connect Gmail</a><br/>'
            + '• GitHub (private repos optional): <a href=\"' + u.github + '\" target=\"_blank\" rel=\"noopener\">Connect GitHub</a><br/><br/>'
            + '<span style=color:#444>Pipeline queued on <code>' + (json.queued||'') + '</code> → intent normalization → opportunities → strategy → message drafts (run workers + message-dispatch per your README).</span>';
          ns.hidden = false;
        }
      } catch (err) {
        status.textContent = String(err);
      }
    });
  </script>
</body>
</html>`);
  });

  app.post("/onboard", async (req, reply) => {
    let body: OnboardBody;
    let resumeFileMeta: { name: string; mime: string; bytes: number } | undefined;
    let linkedInZipMeta: { name: string; mime: string; bytes: number } | undefined;
    let linkedInZipBuf: Buffer | undefined;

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
      .catch((e) => app.log.error({ err: String(e), userId }, "GitHub ingest failed"));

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

    const dispatchBase = process.env.OSCP_DISPATCH_URL?.trim() ?? "http://localhost:3050";
    let dashboardUrl = `http://localhost:3080/index.html?userId=${encodeURIComponent(userId)}`;
    try {
      const du = new URL(process.env.OSCP_DASHBOARD_URL?.trim() ?? "http://localhost:3080/index.html");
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
