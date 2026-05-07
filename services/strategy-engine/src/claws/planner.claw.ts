import { BaseClaw, SharedContext } from '../models/context';

export class PlannerClaw implements BaseClaw {
  name = 'planner-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    const oppType = context.opportunityData?.type;
    
    let plan: string[] = [];

    if (oppType === 'hackathon') {
      plan = [
        'analyze_missing_skills',
        'search_graph_teammates',
        'rank_candidates',
        'select_outreach_strategy',
        'generate_action_plan'
      ];
    } else if (oppType === 'job' || oppType === 'referral') {
      // Referral/job: analyze graph for intro paths, then relationship + strategy
      plan = [
        'search_graph',
        'analyze_relationship',
        'select_outreach_strategy',
        'plan_sequence'
      ];
    } else {
      plan = [
        'analyze_relationship',
        'select_outreach_strategy',
        'generate_action_plan'
      ];
    }

    context.plan = plan;

    context.traces.push({
      agent: this.name,
      reasoning: [
        `Detected opportunity type: ${oppType || 'unknown'}`,
        `Generated execution plan with ${plan.length} steps`
      ],
      confidence: 0.95,
      timestamp: Date.now()
    });

    return context;
  }
}
