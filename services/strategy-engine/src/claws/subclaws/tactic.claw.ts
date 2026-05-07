import { BaseClaw, SharedContext } from '../../models/context';
import { vectorStore } from '../../retrieval/vector_store';
import { telemetry } from '../../lib/telemetry';

export class TacticClaw implements BaseClaw {
  name = 'tactic-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    const span = telemetry.startSpan('tactic-claw-execution');
    const relationshipType = context.results['relationship']?.type || 'cold';
    const persona = context.opportunityData?.targetPersona?.type || 'unknown';
    const oppType = context.opportunityData?.type || 'unknown';
    
    // 1. Retrieval-Augmented Drafting: Fetch historical successes
    const historicalSuccesses = await vectorStore.searchSimilarStrategies(oppType, persona);
    
    let strategy = 'generic_outreach';
    let tone = 'neutral';
    const avoid: string[] = [];
    
    const hasMutuals = (context.results['graphAnalysis']?.mutuals?.length ?? 0) > 0;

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

    context.results['tactic'] = {
      strategy,
      tone,
      channel: 'LinkedIn DM',
      cta: 'Quick discussion',
      avoid
    };

    context.traces.push({
      agent: this.name,
      reasoning: [
        `Inputs -> Relationship: ${relationshipType}, Persona: ${persona}, OppType: ${oppType}`,
        `Retrieval -> Found ${historicalSuccesses.length} similar historical strategies (Best Match: ${historicalSuccesses[0]?.tactic || 'None'})`,
        `Selected Strategy: ${strategy} with tone: ${tone}`
      ],
      confidence: 0.88,
      timestamp: Date.now()
    });

    span.end('success', { strategy });
    return context;
  }
}
