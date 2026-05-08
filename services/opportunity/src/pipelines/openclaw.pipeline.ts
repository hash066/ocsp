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
      hits = await withRetries(() => exa.search(job.seedQuery, job.maxResults));
      recordSpanEnd(spanSearch, "ok", { hits: hits.length });
    }
  } catch (e) {
    recordSpanEnd(spanSearch, "error", { message: String(e) });
    recordSpanEnd(trace, "error", { stage: "exa.search" });
    throw e;
  }

  const createdIds: string[] = [];

  for (const hit of hits) {
    const spanHit = childSpan(trace, "opportunity.hit", { url: hit.url });

    const existing = await findExistingOpportunity(hit.url, hit.title);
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
