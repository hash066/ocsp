import { z } from "zod";

export const ExtractedOpportunitySchema = z.object({
  name: z.string().optional(),
  org: z.string().optional(),
  summary: z.string().optional(),
  signals: z.array(z.string()).default([]),
});

export type ExtractedOpportunity = z.infer<typeof ExtractedOpportunitySchema>;

/**
 * Schema-guided extraction with heuristic confidence + provenance references (line snippets).
 */
export function extractOpportunityFromMarkdown(
  markdown: string,
  sourceUrl: string,
): { payload: ExtractedOpportunity; confidence: number; provenance: { field: string; quote: string }[] } {
  const provenance: { field: string; quote: string }[] = [];
  const lines = markdown.split("\n").map((l) => l.trim());

  let title = "";
  for (const line of lines.slice(0, 25)) {
    if (line.startsWith("# ")) {
      title = line.replace(/^#\s+/, "");
      provenance.push({ field: "name", quote: line.slice(0, 200) });
      break;
    }
  }
  if (!title && lines[0]) {
    title = lines[0].slice(0, 200);
    provenance.push({ field: "name", quote: lines[0].slice(0, 200) });
  }

  const orgMatch = markdown.match(/(?:at|@)\s+([A-Za-z0-9&.,'\-\s]{2,80})/i);
  const org = orgMatch?.[1]?.trim();

  const summary = lines.slice(0, 12).join(" ").slice(0, 800);
  provenance.push({ field: "summary", quote: summary.slice(0, 240) });

  const payload: ExtractedOpportunity = {
    name: title || undefined,
    org,
    summary,
    signals: [],
  };

  const parsed = ExtractedOpportunitySchema.safeParse(payload);
  const safe = parsed.success ? parsed.data : payload;

  let confidence = 0.75;
  if (!safe.name) confidence -= 0.25;
  if (!safe.summary || safe.summary.length < 40) confidence -= 0.2;
  confidence = Math.max(0.1, Math.min(1, confidence));

  return {
    payload: safe,
    confidence,
    provenance: [...provenance, { field: "sourceUrl", quote: sourceUrl }],
  };
}
