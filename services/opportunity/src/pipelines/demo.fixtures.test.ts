import { describe, expect, it } from "vitest";
import { getDemoCrawlResult, getDemoSearchHits } from "./demo.fixtures.js";

describe("demo fixtures", () => {
  it("returns stable hits capped by maxResults", () => {
    const one = getDemoSearchHits("ignored", 1);
    expect(one).toHaveLength(1);
    expect(one[0].url).toContain("demo.oscp.local");

    const two = getDemoSearchHits("ignored", 10);
    expect(two).toHaveLength(2);
  });

  it("getDemoCrawlResult returns markdown for known URL", () => {
    const hit = getDemoSearchHits("q", 1)[0];
    const crawl = getDemoCrawlResult(hit.url);
    expect(crawl.markdown).toContain("AI Builders");
    expect(crawl.metadata.demo).toBe(true);
  });
});
