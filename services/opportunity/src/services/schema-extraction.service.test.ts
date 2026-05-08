import { describe, expect, it } from "vitest";
import { extractOpportunityFromMarkdown } from "./schema-extraction.service.js";

describe("extractOpportunityFromMarkdown", () => {
  it("reads first # heading as name", () => {
    const md = `# Summer Fellowship 2026

Apply at example.org.`;

    const r = extractOpportunityFromMarkdown(md, "https://example.org/fellowship");
    expect(r.payload.name).toBe("Summer Fellowship 2026");
    expect(r.confidence).toBeGreaterThanOrEqual(0.5);
    expect(r.provenance.some((p) => p.field === "sourceUrl")).toBe(true);
  });

  it("lowers confidence when summary is too short", () => {
    const md = `# X\n\nshort`;

    const r = extractOpportunityFromMarkdown(md, "https://x.test");
    expect(r.confidence).toBeLessThan(0.75);
  });
});
