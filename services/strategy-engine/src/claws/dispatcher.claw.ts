import { BaseClaw, SharedContext } from '../models/context';

export class DispatcherClaw implements BaseClaw {
  name = 'dispatcher-claw';

  constructor(
    private subclaws: Record<string, BaseClaw>
  ) {}

  async execute(context: SharedContext): Promise<SharedContext> {
    context.traces.push({
      agent: this.name,
      reasoning: [`Dispatching plan with ${context.plan.length} steps`],
      confidence: 1.0,
      timestamp: Date.now()
    });

    for (const step of context.plan) {
      let subclaw: BaseClaw | undefined;

      if (step === 'analyze_relationship') {
        subclaw = this.subclaws['relationship'];
      } else if (step === 'select_outreach_strategy') {
        subclaw = this.subclaws['tactic'];
      } else if (step === 'search_graph' || step === 'search_graph_teammates') {
        subclaw = this.subclaws['graph'];
      } else if (step === 'analyze_missing_skills') {
        subclaw = this.subclaws['teammate'];
      } else if (step === 'generate_action_plan' || step === 'plan_sequence') {
        subclaw = this.subclaws['sequencing'];
      }
      
      // Additional steps can be handled here as they are added
      
      if (subclaw) {
        context.currentState = `executing: ${step}`;
        
        try {
          context = await subclaw.execute(context);
        } catch (error: any) {
          context.traces.push({
            agent: this.name,
            reasoning: [
              `CRITICAL ERROR in subclaw ${subclaw.name} during step ${step}.`,
              `Error details: ${error.message}`,
              `Workflow degrading gracefully. Continuing to next step if possible.`
            ],
            confidence: 0.0,
            timestamp: Date.now()
          });
          // We intentionally don't throw to allow partial recovery
        }

      } else {
        context.traces.push({
          agent: this.name,
          reasoning: [`No subclaw found for step: ${step}, skipping.`],
          confidence: 0.5,
          timestamp: Date.now()
        });
      }
    }

    return context;
  }
}
