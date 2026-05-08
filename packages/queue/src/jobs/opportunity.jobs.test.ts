import { describe, expect, it } from "vitest";
import { OpportunityPipelineJobSchema } from "./opportunity.jobs.js";

describe("OpportunityPipelineJobSchema", () => {
  it("accepts minimal valid payload", () => {
    const data = OpportunityPipelineJobSchema.parse({
      seedQuery: "hackathons in Berlin",
      maxResults: 5,
    });
    expect(data.seedQuery).toBe("hackathons in Berlin");
    expect(data.maxResults).toBe(5);
    expect(data.traceId).toBeUndefined();
  });

  it("defaults maxResults to 10", () => {
    const data = OpportunityPipelineJobSchema.parse({ seedQuery: "x" });
    expect(data.maxResults).toBe(10);
  });

  it("rejects empty seedQuery", () => {
    expect(() =>
      OpportunityPipelineJobSchema.parse({ seedQuery: "", maxResults: 10 }),
    ).toThrow();
  });

  it("rejects maxResults out of range", () => {
    expect(() =>
      OpportunityPipelineJobSchema.parse({ seedQuery: "ok", maxResults: 51 }),
    ).toThrow();
  });
});
