import Anthropic from "@anthropic-ai/sdk";
import { oscpStrict, requireEnv, telemetry } from "@oscp/utils";
import { BaseClaw, SharedContext } from "../../models/context";
import { vectorStore } from "../../retrieval/vector_store";

export class TacticClaw implements BaseClaw {
  name = "tactic-claw";
  private anthropic: Anthropic | null;
  private anthropicModel: string;

  constructor() {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    this.anthropic = key ? new Anthropic({ apiKey: key }) : null;
    // Must be a model id available to this account. Defaults to a safe, fast option.
    this.anthropicModel = (process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5-20251001").trim();
  }

  async execute(context: SharedContext): Promise<SharedContext> {
    if (oscpStrict()) {
      requireEnv("ANTHROPIC_API_KEY");
    }

    const span = telemetry.startSpan("tactic-claw-execution");
    const relationshipType = context.results["relationship"]?.type || "cold";
    const persona = context.opportunityData?.targetPersona?.type || "unknown";
    const oppType = context.opportunityData?.type || "unknown";

    const historicalSuccesses = await vectorStore.searchSimilarStrategies(oppType, persona);

    const hasMutuals = (context.results["graphAnalysis"]?.mutuals?.length ?? 0) > 0;

    let strategy = "generic_outreach";
    let tone = "neutral";
    let avoid: string[] = [];
    let channel = "LinkedIn DM";
    let cta = "Quick discussion";

    if (this.anthropic) {
      try {
        const prompt = `
        Determine the best outreach strategy for this opportunity.
        Target Persona: ${persona}
        Opportunity Type: ${oppType}
        Relationship: ${relationshipType}
        Has Mutual Connections: ${hasMutuals}
        Historical Successes: ${JSON.stringify(historicalSuccesses)}

        Return a JSON object with strictly these keys:
        - strategy: short string naming the tactic (e.g. "warm_intro", "collaborative_builder")
        - tone: string describing tone (e.g. "casual, excited")
        - channel: string channel to use (e.g. "LinkedIn DM")
        - cta: string description of the call to action
        - avoid: array of strings to avoid (e.g. ["corporate language", "buzzwords"])
        `;

        const response = await this.anthropic.messages.create({
          model: this.anthropicModel,
          max_tokens: 300,
          system: "You are an expert strategy engine mapping contexts to communication tactics.",
          messages: [{ role: "user", content: prompt }],
        });

        // --- ACTUAL TOKEN MAPPING ---
        void telemetry.recordLlmUsage({
          userId: context.userProfile.id || "unknown",
          workflowId: context.workflowId,
          model: this.anthropicModel,
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          metadata: {
            tactic: "strategy_selection",
            oppId: context.opportunityData.id
          }
        });
        // ---------------------------

        const text = (response.content[0] as { text?: string }).text ?? "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as Record<string, unknown>;
          strategy = (parsed.strategy as string) || strategy;
          tone = (parsed.tone as string) || tone;
          channel = (parsed.channel as string) || channel;
          cta = (parsed.cta as string) || cta;
          avoid = (parsed.avoid as string[]) || avoid;
        }
      } catch (err) {
        console.error("LLM evaluation failed.", err);
        if (oscpStrict()) {
          throw err;
        }
      }
    }

    if (!oscpStrict()) {
      if (!process.env.ANTHROPIC_API_KEY?.trim() || strategy === "generic_outreach") {
        if (hasMutuals && (oppType === "job" || oppType === "referral")) {
          strategy = "warm_intro";
          tone = "warm, collegial";
        } else if (relationshipType === "warm" && persona === "founder") {
          strategy = "warm_value_first";
          tone = "concise, high-signal";
        } else if (relationshipType === "cold" && persona === "recruiter") {
          strategy = "concise_credibility";
          tone = "direct, proof-heavy";
        } else if (oppType === "hackathon") {
          strategy = "collaborative_builder";
          tone = "casual, excited";
          avoid.push("corporate language");
        } else if (persona === "founder" && relationshipType === "cold") {
          strategy = "value_first_warmup";
          tone = "thoughtful, proof-driven";
        }
      }
    }

    context.results["tactic"] = {
      strategy,
      tone,
      channel,
      cta,
      avoid,
    };

    context.traces.push({
      agent: this.name,
      reasoning: [
        `Inputs -> Relationship: ${relationshipType}, Persona: ${persona}, OppType: ${oppType}`,
        `Retrieval -> Found ${historicalSuccesses.length} similar historical strategies`,
        `Selected Strategy: ${strategy} with tone: ${tone}`,
      ],
      confidence: 0.9,
      timestamp: Date.now(),
    });

    span.end("success", { strategy });
    return context;
  }
}
