import { BaseClaw, SharedContext } from '../../models/context';
import { vectorStore } from '../../retrieval/vector_store';
import { telemetry } from '../../lib/telemetry';
import Anthropic from '@anthropic-ai/sdk';

export class TacticClaw implements BaseClaw {
  name = 'tactic-claw';
  private anthropic: Anthropic;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || 'dummy_key_to_allow_instantiation',
    });
  }

  async execute(context: SharedContext): Promise<SharedContext> {
    const span = telemetry.startSpan('tactic-claw-execution');
    const relationshipType = context.results['relationship']?.type || 'cold';
    const persona = context.opportunityData?.targetPersona?.type || 'unknown';
    const oppType = context.opportunityData?.type || 'unknown';
    
    // 1. Retrieval-Augmented Drafting: Fetch historical successes
    const historicalSuccesses = await vectorStore.searchSimilarStrategies(oppType, persona);
    
    const hasMutuals = (context.results['graphAnalysis']?.mutuals?.length ?? 0) > 0;

    let strategy = 'generic_outreach';
    let tone = 'neutral';
    let avoid: string[] = [];
    let channel = 'LinkedIn DM';
    let cta = 'Quick discussion';

    if (process.env.ANTHROPIC_API_KEY) {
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
          model: 'claude-3-haiku-20240307',
          max_tokens: 300,
          system: "You are an expert strategy engine mapping contexts to communication tactics.",
          messages: [{ role: 'user', content: prompt }]
        });

        const text = (response.content[0] as any).text;
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          strategy = parsed.strategy || strategy;
          tone = parsed.tone || tone;
          channel = parsed.channel || channel;
          cta = parsed.cta || cta;
          avoid = parsed.avoid || avoid;
        }
      } catch (err) {
        console.error("LLM evaluation failed, falling back to rules.", err);
      }
    }

    if (!process.env.ANTHROPIC_API_KEY || strategy === 'generic_outreach') {
      // Fallback rules if LLM fails or is unconfigured
      if (hasMutuals && (oppType === 'job' || oppType === 'referral')) {
        strategy = 'warm_intro';
        tone = 'warm, collegial';
      } else if (relationshipType === 'warm' && persona === 'founder') {
        strategy = 'warm_value_first';
        tone = 'concise, high-signal';
      } else if (relationshipType === 'cold' && persona === 'recruiter') {
        strategy = 'concise_credibility';
        tone = 'direct, proof-heavy';
      } else if (oppType === 'hackathon') {
        strategy = 'collaborative_builder';
        tone = 'casual, excited';
        avoid.push('corporate language');
      } else if (persona === 'founder' && relationshipType === 'cold') {
        strategy = 'value_first_warmup';
        tone = 'thoughtful, proof-driven';
      }
    }

    context.results['tactic'] = {
      strategy,
      tone,
      channel,
      cta,
      avoid
    };

    context.traces.push({
      agent: this.name,
      reasoning: [
        `Inputs -> Relationship: ${relationshipType}, Persona: ${persona}, OppType: ${oppType}`,
        `Retrieval -> Found ${historicalSuccesses.length} similar historical strategies`,
        `Selected Strategy: ${strategy} with tone: ${tone}`
      ],
      confidence: 0.90,
      timestamp: Date.now()
    });

    span.end('success', { strategy });
    return context;
  }
}
