import { BaseClaw, SharedContext } from '../../models/context';

export class RelationshipClaw implements BaseClaw {
  name = 'relationship-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    let score = 0;
    const reasoning: string[] = [];

    // Mock logic based on user rules
    const user = context.userProfile || {};
    const target = context.opportunityData?.targetPersona || {};
    const graph = context.graphData || {};

    if (user.college && user.college === target.college) {
      score += 25;
      reasoning.push('same college (+25)');
    }
    
    if (graph.mutualConnections?.length > 0) {
      score += 20;
      reasoning.push(`mutual connection via ${graph.mutualConnections[0]?.name ?? 'network'} (+20)`);
    }

    if (graph.sharedCommunities?.length > 0) {
      score += 15;
      reasoning.push(`shared communities: ${graph.sharedCommunities.join(', ')} (+15)`);
    }

    let type = 'cold';
    if (score >= 60) type = 'warm';
    else if (score >= 20) type = 'semi-warm';

    context.results['relationship'] = {
      score,
      type,
      sharedContext: reasoning
    };

    context.traces.push({
      agent: this.name,
      reasoning: [
        `Calculated relationship score: ${score}`,
        `Classified as: ${type}`,
        ...reasoning
      ],
      confidence: 0.85,
      timestamp: Date.now()
    });

    return context;
  }
}
