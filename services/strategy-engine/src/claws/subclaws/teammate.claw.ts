import { BaseClaw, SharedContext } from '../../models/context';

export class TeammateClaw implements BaseClaw {
  name = 'teammate-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    const oppSkills: string[] = context.opportunityData?.requiredSkills || [];
    const userSkills: string[] = context.userProfile?.skills || [];
    const graphCandidates: any[] = context.graphData?.network || [];

    const reasoning: string[] = [];
    let compatibilityScore = 0;
    
    // 1. Identify Missing Skills
    const missingSkills = oppSkills.filter(skill => !userSkills.includes(skill));
    reasoning.push(`Identified missing skills: ${missingSkills.join(', ')}`);

    // 2. Find Compatible Teammates in Graph
    const recommendedTeammates: any[] = [];
    
    for (const candidate of graphCandidates) {
      let candidateScore = 0;
      const candidateSkills = candidate.skills || [];
      
      // Skill overlap
      const skillMatch = missingSkills.filter(skill => candidateSkills.includes(skill));
      if (skillMatch.length > 0) {
        candidateScore += (skillMatch.length * 20); // 20 pts per matched skill
      }
      
      // Shared hackathon context
      if (candidate.hackathonActivity && context.userProfile?.hackathonActivity) {
        candidateScore += 15;
      }
      
      if (candidateScore > 0) {
        recommendedTeammates.push({
          name: candidate.name,
          matchedSkills: skillMatch,
          score: candidateScore
        });
      }
    }

    // Sort by score
    recommendedTeammates.sort((a, b) => b.score - a.score);
    
    if (recommendedTeammates.length > 0) {
      compatibilityScore = recommendedTeammates[0].score;
      reasoning.push(`Found ${recommendedTeammates.length} compatible candidates in graph.`);
      reasoning.push(`Top candidate: ${recommendedTeammates[0].name} (Score: ${compatibilityScore})`);
    } else {
      reasoning.push('No candidates found matching the missing skills.');
    }

    context.results['teammateAnalysis'] = {
      missingSkills,
      recommendedTeammates,
      compatibilityScore
    };

    context.traces.push({
      agent: this.name,
      reasoning,
      confidence: recommendedTeammates.length > 0 ? 0.90 : 0.40,
      timestamp: Date.now()
    });

    return context;
  }
}
