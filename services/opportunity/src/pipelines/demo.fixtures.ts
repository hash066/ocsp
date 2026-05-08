import type { ExaHit } from "./exa.pipeline.js";
import type { CrawlResult } from "./firecrawl.pipeline.js";

/** Stable demo URLs — no outbound HTTP; markdown is inlined for extraction. */
const DEMO_SOURCES: Array<{ hit: ExaHit; markdown: string }> = [
  {
    hit: {
      url: "https://demo.oscp.local/events/ai-build-weekend",
      title: "AI Builders Weekend 2026 — Demo Event Page",
    },
    markdown: `# AI Builders Weekend 2026

Hosted by **BroDemo Labs** in collaboration with the Open Source Collective.

## About
A 48-hour build sprint focused on agentic workflows, retrieval, and outreach tooling.
Teams of up to 4. **Prizes** for best use of provenance and observability.

## When & where
- **Dates:** 14–15 June 2026  
- **Venue:** Demo Convention Center, online hybrid track available.

Register at the organiser page — spaces limited to 200 builders.
`,
  },
  {
    hit: {
      url: "https://demo.oscp.local/hackathons/global-health-datathon",
      title: "Global Health Datathon — Call for ML Engineers",
    },
    markdown: `# Global Health Datathon

Organised by **HealthData Alliance** with support from regional hospitals.

We need engineers with **computer vision** and **tabular ML** experience.
Remote-friendly; timezone-friendly standups.

Apply by **30 May 2026**. Mentors from WHO-affiliated research groups.
`,
  },
];

export function getDemoSearchHits(seedQuery: string, maxResults: number): ExaHit[] {
  void seedQuery;
  return DEMO_SOURCES.slice(0, Math.min(maxResults, DEMO_SOURCES.length)).map((s) => s.hit);
}

export function getDemoCrawlResult(url: string): CrawlResult {
  const row = DEMO_SOURCES.find((s) => s.hit.url === url);
  const markdown =
    row?.markdown ??
    `# Demo page\n\nNo fixture for this URL in PIPELINE_DEMO. Seed was preserved for traceability.\n\n_Query context:_ offline demo mode.`;
  return {
    markdown,
    metadata: {
      source: "pipeline_demo_fixture",
      demo: true,
      fixtureUrl: url,
    },
  };
}
