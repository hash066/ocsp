import { BaseClaw, SharedContext } from '../../models/context';

export class GraphClaw implements BaseClaw {
  name = 'graph-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    const user = context.userProfile || {};
    const graph = context.graphData || {};
    const target = context.opportunityData?.targetPersona || {};

    let reachable = false;
    let trustScore = 0;
    const bestPath: string[] = [];
    const mutuals: string[] = [];
    const recommendedIntroducers: string[] = [];
    const reasoning: string[] = [];

    // Mock graph evaluation
    if (graph.mutualConnections && graph.mutualConnections.length > 0) {
      reachable = true;
      trustScore += 50;
      mutuals.push(...graph.mutualConnections.map((m: any) => m.name));
      recommendedIntroducers.push(mutuals[0]); // Pick first as best for MVP
      bestPath.push(user.name || 'User');
      bestPath.push(mutuals[0]);
      bestPath.push(target.name || 'Target');
      
      reasoning.push(`Found ${mutuals.length} mutual connections.`);
      reasoning.push(`Identified ${mutuals[0]} as highest trust intermediary.`);
    } else {
      reasoning.push('No mutual connections found. Direct outreach required.');
      trustScore += 10;
    }

    // Add shared event/group logic
    if (graph.sharedCommunities && graph.sharedCommunities.length > 0) {
      reachable = true;
      trustScore += 30;
      reasoning.push(`Detected shared communities: ${graph.sharedCommunities.join(', ')}`);
    }

    context.results['graphAnalysis'] = {
      reachable,
      bestPath,
      trustScore,
      mutuals,
      recommendedIntroducers
    };

    context.traces.push({
      agent: this.name,
      reasoning,
      confidence: reachable ? 0.88 : 0.60,
      timestamp: Date.now()
    });

    return context;
  }
}
