import { BaseClaw, SharedContext } from '../../models/context';

export class RelationshipClaw implements BaseClaw {
  name = 'relationship-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    let score = 0;
    const reasoning: string[] = [];

    const user = context.userProfile || {};
    const target = context.opportunityData?.targetPersona || {};
    const graph = context.graphData || {};

    if (user.college && target.college && user.college.toLowerCase() === target.college.toLowerCase()) {
      score += 25;
      reasoning.push('same college (+25)');
    }
    
    if (graph.mutualConnections && graph.mutualConnections.length > 0) {
      score += 20;
      reasoning.push(`mutual connection via ${graph.mutualConnections[0]?.name ?? 'network'} (+20)`);
    }

    if (graph.sharedCommunities && graph.sharedCommunities.length > 0) {
      score += 15;
      reasoning.push(`shared communities: ${graph.sharedCommunities.join(', ')} (+15)`);
    }

    if (user.previousCompanies && target.previousCompanies) {
      const overlap = user.previousCompanies.filter((c: string) => target.previousCompanies.includes(c));
      if (overlap.length > 0) {
        score += 30;
        reasoning.push(`former colleagues at ${overlap[0]} (+30)`);
      }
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
      confidence: 0.90,
      timestamp: Date.now()
    });

    return context;
  }
}
