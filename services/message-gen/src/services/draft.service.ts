import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Variant } from "@oscp/types";
import Anthropic from "@anthropic-ai/sdk";
import { oscpStrict, requireEnv } from "@oscp/utils";

const __dirname = dirname(fileURLToPath(import.meta.url));

export class DraftService {
  private guideContent: string;
  private anthropic: Anthropic | null;

  constructor() {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    this.anthropic = key ? new Anthropic({ apiKey: key }) : null;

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

    const { targetPersona, tacticId, targetPostUrl, asset } = context;

    let hookInstruction = "Start naturally.";
    if (typeof targetPostUrl === "string" && targetPostUrl) {
      hookInstruction = `CRITICAL: The input contains a Target Post URL (${targetPostUrl}). You MUST start the message by referencing a specific technical detail from that post. DO NOT say "I saw your profile".`;
    }

    let noAskInstruction = "";
    if (tacticId === "indirect") {
      noAskInstruction = `CRITICAL: This is an Indirect tactic. The message MUST contain a question mark "?" but ZERO mentions of "hiring", "job", or "internship".`;
    }

    const systemPrompt = `
      You are an expert cold outreach message generator.
      Review the MEGA-GUIDE below to understand styles, anti-AI rules, and tone:
      ${this.guideContent}
      
      Generate 3 distinct variants of an outreach message:
      1. Direct/Cracked
      2. Indirect/Conversational
      3. Value-First
      
      Context:
      Target Persona: ${String(targetPersona)}
      Tactic: ${String(tacticId)}
      Proof of Work Asset: ${JSON.stringify(asset)}
      
      ${hookInstruction}
      ${noAskInstruction}
      
      Format your response strictly as a JSON array of variants matching this schema, with no markdown code blocks outside the JSON:
      [
        { 
          "id": "uuid", 
          "style": "string", 
          "content": "string", 
          "rationale": "string", 
          "sequenceStep": 1, 
          "confidenceScore": 0.9 
        }
      ]
    `;

    const response = await this.anthropic.messages.create({
      model: "claude-3-haiku-20240307",
      max_tokens: 1500,
      system: "You are an expert cold outreach generator.",
      messages: [{ role: "user", content: systemPrompt }],
    });

    try {
      const text = (response.content[0] as { text?: string }).text ?? "";
      const jsonMatch = text.match(/\[\s*\{.*\}\s*\]/s);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as Variant[];
      }
      return JSON.parse(text) as Variant[];
    } catch (err) {
      console.error("Failed to parse LLM output as JSON:", err);
      throw new Error("Invalid generation from LLM");
    }
  }
}
