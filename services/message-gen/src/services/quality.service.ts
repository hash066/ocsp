import type { Variant } from "@oscp/types";

function wordCount(s: string): number {
  return String(s || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function scoreVariant(v: Variant): { score: number; breakdown: Record<string, number> } {
  const content = String(v.content ?? "");
  const lower = content.toLowerCase();

  const breakdown: Record<string, number> = {};

  // Specificity: links, numbers, proper nouns-ish signals.
  const hasUrl = /https?:\/\//.test(content);
  const hasNumber = /\b\d{1,4}\b/.test(content);
  const hasConcreteMarker = /\b(luma|github|repo|solana|bengaluru|blr|hsr|meetup|residency|cohort)\b/i.test(
    content,
  );
  breakdown.specificity = clamp01((hasUrl ? 0.5 : 0) + (hasNumber ? 0.25 : 0) + (hasConcreteMarker ? 0.25 : 0));

  // Brevity fit by channel.
  const wc = wordCount(content);
  const ch = v.channel ?? "email";
  if (ch === "linkedin_dm") {
    breakdown.brevity = clamp01(content.length >= 200 && content.length <= 450 ? 1 : content.length < 200 ? 0.6 : 0.4);
  } else {
    breakdown.brevity = clamp01(wc >= 80 && wc <= 160 ? 1 : wc < 80 ? 0.6 : 0.4);
  }

  // CTA: exactly one question is usually good.
  const qMarks = (content.match(/\?/g) ?? []).length;
  breakdown.cta = clamp01(qMarks === 1 ? 1 : qMarks === 0 ? 0.4 : 0.6);

  // Anti-fluff: penalize generic openings and corporate filler.
  const genericOpen =
    /^\s*(hi|hello|hey)\b/.test(lower) &&
    (lower.includes("hope you're well") || lower.includes("hope you are well") || lower.includes("i hope"));
  const corpFiller = /\b(delve|tapestry|pivotal|leverage|unlock|navigate|testament|underscore|supercharge|seamless|synergy)\b/i.test(
    content,
  );
  const vaguePraise = /\b(amazing|incredible|awesome|love your work|great work)\b/i.test(content);
  breakdown.human = clamp01(1 - (genericOpen ? 0.35 : 0) - (corpFiller ? 0.35 : 0) - (vaguePraise ? 0.2 : 0));

  const score =
    0.35 * breakdown.specificity +
    0.25 * breakdown.brevity +
    0.2 * breakdown.cta +
    0.2 * breakdown.human;

  return { score: clamp01(score), breakdown };
}

export class QualityService {
  processDrafts(variants: Variant[]): Variant[] {
    const cleaned = variants.map((variant) => {
      let content = String(variant.content ?? "");
      content = content.replace(/—/g, "-");
      content = content.replace(
        /\b(delve|tapestry|pivotal|leverage|unlock|navigate|testament|underscore|supercharge|seamless|synergy)\b/gi,
        "",
      );
      content = content.replace(/\s{2,}/g, " ").trim();

      // Enforce channel-specific max lengths without hard-truncating everything.
      if (variant.channel === "linkedin_dm" && content.length > 480) {
        content = `${content.substring(0, 477)}...`;
      }
      if (variant.channel !== "linkedin_dm" && content.length > 1200) {
        content = `${content.substring(0, 1197)}...`;
      }

      const { score, breakdown } = scoreVariant({ ...variant, content });
      return {
        ...variant,
        content,
        confidenceScore: typeof variant.confidenceScore === "number" ? variant.confidenceScore : score,
        humanLikenessScore: breakdown.human,
        scoreBreakdown: breakdown,
      };
    });

    // Pick a recommended best per-channel using our score. (UI can surface this.)
    const bestByChannel = new Map<string, { idx: number; score: number }>();
    cleaned.forEach((v, idx) => {
      const ch = v.channel ?? "email";
      const s = typeof v.confidenceScore === "number" ? v.confidenceScore : 0;
      const cur = bestByChannel.get(ch);
      if (!cur || s > cur.score) bestByChannel.set(ch, { idx, score: s });
    });

    return cleaned.map((v, idx) => {
      const ch = v.channel ?? "email";
      const best = bestByChannel.get(ch);
      return { ...v, recommended: best ? best.idx === idx : false };
    });
  }
}
