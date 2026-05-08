import type { OpportunityPipelineJob } from "@oscp/queue";
import { prisma } from "@oscp/db";
import {
  assertPipelineDemoAllowed,
  childSpan,
  oscpStrict,
  recordSpanEnd,
  requireEnvWhenStrict,
  startTrace,
} from "@oscp/utils";
import { ExaSearchPipeline } from "./exa.pipeline.js";
import { FirecrawlPipeline } from "./firecrawl.pipeline.js";
import { playwrightFallback } from "./playwright.fallback.js";
import { getDemoCrawlResult, getDemoSearchHits } from "./demo.fixtures.js";
import { storeRawSnapshot } from "../services/snapshot.service.js";
import { extractOpportunityFromMarkdown } from "../services/schema-extraction.service.js";
import { findExistingOpportunity } from "../services/dedupe.service.js";

function normalizeLocationSeed(q: string): { city?: string; country?: string } {
  const s = q.toLowerCase();
  if (s.includes("bangalore") || s.includes("bengaluru") || s.includes("blr")) {
    return { city: "Bengaluru", country: "India" };
  }
  if (s.includes("mumbai")) return { city: "Mumbai", country: "India" };
  if (s.includes("delhi")) return { city: "Delhi", country: "India" };
  if (s.includes("hyderabad")) return { city: "Hyderabad", country: "India" };
  return {};
}

function expandQueries(seedQuery: string, maxQueries: number): string[] {
  const seed = seedQuery.trim();
  if (!seed) return [];

  const { city } = normalizeLocationSeed(seed);
  const loc = city ? ` ${city}` : "";

  // Prefer sources that can be crawled without auth walls (avoid LinkedIn).
  const templates = [
    `${seed}${loc} hacker house`,
    `${seed}${loc} founder residency`,
    `${seed}${loc} builder residency`,
    `${seed}${loc} cohort program apply`,
    `${seed}${loc} fellowship program apply`,
    `${seed}${loc} demo day event`,
    `${seed}${loc} tech community events`,
    `${seed}${loc} lu.ma`,
    `${seed}${loc} site:lu.ma`,
    `${seed}${loc} meetup event`,
    `${seed}${loc} open source community`,
    `${seed}${loc} accelerator residency`,
  ];

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const t of [seed, ...templates]) {
    const k = t.toLowerCase().replace(/\s+/g, " ").trim();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    unique.push(t.trim());
    if (unique.length >= maxQueries) break;
  }
  return unique;
}

async function withRetries<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw last;
}

/**
 * OpenClaw-style orchestration: validated inputs, retries, spans, provenance on artifacts.
 * (Implementation lives in opportunity service — not strategy-engine.)
 */
export async function runOpportunityPipeline(job: OpportunityPipelineJob) {
  const demo = process.env.PIPELINE_DEMO === "true";
  if (demo) {
    assertPipelineDemoAllowed();
  } else if (oscpStrict()) {
    requireEnvWhenStrict("EXA_API_KEY");
    requireEnvWhenStrict("FIRECRAWL_API_KEY");
  }

  const trace = startTrace("opportunity.pipeline", {
    seedQuery: job.seedQuery,
    ...(job.traceId ? { parentTraceId: job.traceId } : {}),
    ...(demo ? { demo: true } : {}),
  });

  const exa = new ExaSearchPipeline(process.env.EXA_API_KEY);
  const firecrawl = new FirecrawlPipeline(process.env.FIRECRAWL_API_KEY);

  const spanSearch = childSpan(trace, demo ? "demo.search" : "exa.search");
  let hits: Awaited<ReturnType<ExaSearchPipeline["search"]>> = [];
  try {
    if (demo) {
      hits = getDemoSearchHits(job.seedQuery, job.maxResults);
      recordSpanEnd(spanSearch, "ok", { hits: hits.length, provider: "fixture" });
    } else {
      const multi =
        (process.env.OSCP_PIPELINE_MULTI_QUERY ?? "true").toLowerCase() !== "false";
      const maxQueries = Math.min(
        20,
        Math.max(1, Number(process.env.OSCP_PIPELINE_MAX_QUERIES ?? 10)),
      );
      const queries = multi ? expandQueries(job.seedQuery, maxQueries) : [job.seedQuery];

      const perQuery = Math.max(3, Math.ceil(job.maxResults / Math.max(1, Math.min(queries.length, 6))));
      const urlSeen = new Set<string>();
      const merged: typeof hits = [];

      for (const q of queries) {
        const qHits = await withRetries(() => exa.search(q, Math.min(perQuery, job.maxResults)));
        for (const h of qHits) {
          const key = h.url.trim().toLowerCase();
          if (!key || urlSeen.has(key)) continue;
          urlSeen.add(key);
          merged.push(h);
          if (merged.length >= job.maxResults) break;
        }
        if (merged.length >= job.maxResults) break;
      }

      hits = merged;
      recordSpanEnd(spanSearch, "ok", { hits: hits.length, queries: queries.length, perQuery });
    }
  } catch (e) {
    recordSpanEnd(spanSearch, "error", { message: String(e) });
    recordSpanEnd(trace, "error", { stage: "exa.search" });
    throw e;
  }

  const createdIds: string[] = [];

  for (const hit of hits) {
    const spanHit = childSpan(trace, "opportunity.hit", { url: hit.url });

    const existing = await findExistingOpportunity(hit.url, hit.title, job.userId ?? null);
    if (existing) {
      recordSpanEnd(spanHit, "ok", { skipped: "dedupe", existingId: existing.id });
      continue;
    }

    let crawl: Awaited<ReturnType<FirecrawlPipeline["scrape"]>>;
    let source: "firecrawl" | "playwright" | "demo_fixture";

    if (demo) {
      crawl = getDemoCrawlResult(hit.url);
      source = "demo_fixture";
    } else {
      crawl = await firecrawl.scrape(hit.url);
      source = "firecrawl";
      if (!crawl) {
        crawl = await playwrightFallback(hit.url);
        source = "playwright";
      }
    }

    if (!crawl) {
      recordSpanEnd(spanHit, "error", { reason: "crawl_failed" });
      continue;
    }

    const snapshot = await storeRawSnapshot(hit.url, source, crawl.markdown, {
      ...crawl.metadata,
      pipelineTraceId: trace.traceId,
    });

    const extracted = extractOpportunityFromMarkdown(crawl.markdown, hit.url);

    const artifact = await prisma.extractionArtifact.create({
      data: {
        snapshotId: snapshot.id,
        sourceUrl: hit.url,
        schemaName: "opportunity.v1",
        payload: extracted.payload,
        confidence: extracted.confidence,
        provenance: extracted.provenance,
        method: "schema-extraction.service",
      },
    });

    const title = extracted.payload.name ?? hit.title;

    const opp = await prisma.opportunity.create({
      data: {
        userId: job.userId ?? null,
        title,
        url: hit.url,
        canonicalOrg: extracted.payload.org ?? null,
        summary: extracted.payload.summary ?? null,
        extractionId: artifact.id,
        metadata: {
          signals: extracted.payload.signals,
          traceId: trace.traceId,
          ...(demo ? { demo: true } : {}),
        },
      },
    });

    createdIds.push(opp.id);
    recordSpanEnd(spanHit, "ok", { opportunityId: opp.id, confidence: extracted.confidence });
  }

  recordSpanEnd(trace, "ok", { created: createdIds.length });
  return { traceId: trace.traceId, createdIds };
}
