import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Variant } from "@oscp/types";
import Anthropic from "@anthropic-ai/sdk";
import { oscpStrict, requireEnv, telemetry } from "@oscp/utils";

const __dirname = dirname(fileURLToPath(import.meta.url));

type Channel = "email" | "linkedin_dm";

function extractJsonArray(text: string): unknown {
  // Prefer fenced JSON if present, else attempt to find first [...] block.
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return JSON.parse(fenced[1]);
  const arr = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (arr?.[0]) return JSON.parse(arr[0]);
  return JSON.parse(text);
}

export class DraftService {
  private guideContent: string;
  private anthropic: Anthropic | null;
  private anthropicModel: string;

  constructor() {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    this.anthropic = key ? new Anthropic({ apiKey: key }) : null;
    // Must be a model id available to this account. Defaults to a safe, fast option.
    this.anthropicModel = (process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5-20251001").trim();

    const guidePath = join(__dirname, "../../../COLD OUTREACH MEGA-GUIDE.md");
    try {
      this.guideContent = readFileSync(guidePath, "utf-8");
    } catch (e) {
      if (oscpStrict()) {
        throw new Error(
          `Missing COLD OUTREACH MEGA-GUIDE.md at ${guidePath}. Check repo checkout or set OSCP_STRICT=false for dev.`,
          { cause: e },
        );
      }
      this.guideContent = "Minimal offline instructions — add OSCP_STRICT=true only when the guide file is present.";
    }
  }

  async generateDrafts(context: Record<string, unknown>): Promise<Variant[]> {
    if (oscpStrict()) {
      requireEnv("ANTHROPIC_API_KEY");
    }
    if (!this.anthropic) {
      throw new Error("ANTHROPIC_API_KEY is required to generate drafts.");
    }

    const { targetPersona, tacticId, targetPostUrl, asset, resumeSnippet, opportunity, connections } = context;

    let hookInstruction = "Start naturally.";
    if (typeof targetPostUrl === "string" && targetPostUrl) {
      hookInstruction = `CRITICAL: The input contains a Target Post URL (${targetPostUrl}). You MUST start the message by referencing a specific technical detail from that post. DO NOT say "I saw your profile".`;
    }

    let noAskInstruction = "";
    if (tacticId === "indirect") {
      noAskInstruction = `CRITICAL: This is an Indirect tactic. The message MUST contain a question mark "?" but ZERO mentions of "hiring", "job", or "internship".`;
    }

    const ctxBlock = `
Context (JSON):
{
  "targetPersona": ${JSON.stringify(String(targetPersona))},
  "tacticId": ${JSON.stringify(String(tacticId))},
  "proofOfWorkAsset": ${JSON.stringify(asset)},
  "opportunity": ${JSON.stringify(opportunity)},
  "recentConnections": ${JSON.stringify(connections)},
  "resumeExcerpt": ${JSON.stringify(typeof resumeSnippet === "string" ? resumeSnippet.slice(0, 1200) : "")},
  "targetPostUrl": ${JSON.stringify(typeof targetPostUrl === "string" ? targetPostUrl : "")}
}
`;

    const styleRules = `
You generate outreach drafts that feel human and specific.
Hard rules:
- NEVER address the message to the user running this tool. The recipient is an external person/org.
- Do NOT start with a person's handle/username (e.g. "octocat-"). If you don't know the recipient name, start with "Hey" or "Hey —".
- Avoid "Hope you're well".
- Do NOT use corporate filler (\"delighted\", \"leverage\", \"unlock\", etc.)
- No generic praise. Reference 1 concrete detail from the opportunity or post.
- 1 ask only. Clear CTA.
- Use short sentences. No long paragraphs.
${hookInstruction}
${noAskInstruction}
`;

    const makePrompt = (channel: Channel) => {
      const channelRules =
        channel === "email"
          ? `
Channel: email
Constraints:
- Provide a subject line.
- 80–160 words.
- End with a single question CTA.
`
          : `
Channel: linkedin_dm
Constraints:
- No subject line.
- 250–450 characters.
- Softer CTA, still a single question.
`;

      return `
${styleRules}
Review the MEGA-GUIDE for tactics/anti-AI style:
${this.guideContent}

${channelRules}
Generate exactly 3 variants with styles: Direct/Cracked, Indirect/Conversational, Value-First.

Return ONLY valid JSON (no markdown, no commentary) as:
[
  {
    "id":"uuid",
    "channel":"${channel}",
    "style":"Direct/Cracked",
    "subject":"(email only)",
    "content":"...",
    "rationale":"hook/proof/ask in 1-2 sentences",
    "sequenceStep":1,
    "confidenceScore":0.0
  }
]

${ctxBlock}
`;
    };

    const runOnce = async (channel: Channel): Promise<Variant[]> => {
      const response = await this.anthropic!.messages.create({
        model: this.anthropicModel,
        max_tokens: channel === "email" ? 1600 : 1200,
        system: "You are an expert cold outreach generator. Return only JSON.",
        messages: [{ role: "user", content: makePrompt(channel) }],
      });

      // --- ACTUAL TOKEN MAPPING ---
      void telemetry.recordLlmUsage({
        userId: (context.userId as string) || "unknown",
        workflowId: (context.workflowId as string) || "draft-gen",
        model: this.anthropicModel,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        metadata: { channel, task: "draft_generation" }
      });
      // ---------------------------

      const text = (response.content[0] as { text?: string }).text ?? "";
      const parsed = extractJsonArray(text) as Variant[];
      return (Array.isArray(parsed) ? parsed : []).map((v) => ({
        ...v,
        channel,
      }));
    };

    const channels: Channel[] = ["email", "linkedin_dm"];
    const all: Variant[] = [];
    for (const ch of channels) {
      try {
        all.push(...(await runOnce(ch)));
      } catch (e) {
        // Guardrail: one retry forcing "ONLY JSON".
        const response = await this.anthropic.messages.create({
          model: this.anthropicModel,
          max_tokens: ch === "email" ? 1600 : 1200,
          system: "Return ONLY raw JSON. No markdown. No prose.",
          messages: [{ role: "user", content: makePrompt(ch) }],
        });
        const text = (response.content[0] as { text?: string }).text ?? "";
        const parsed = extractJsonArray(text) as Variant[];
        all.push(
          ...(Array.isArray(parsed) ? parsed : []).map((v) => ({
            ...v,
            channel: ch,
          })),
        );
      }
    }

    return all;
  }
}
