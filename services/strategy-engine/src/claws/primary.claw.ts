import { BaseClaw, SharedContext } from '../models/context';

export class PrimaryClaw implements BaseClaw {
  name = 'primary-strategy-claw';

  constructor(
    private planner: BaseClaw,
    private dispatcher: BaseClaw,
    private memory: BaseClaw
  ) {}

  async execute(context: SharedContext): Promise<SharedContext> {
    context.traces.push({
      agent: this.name,
      reasoning: ['Starting primary workflow orchestration'],
      confidence: 1.0,
      timestamp: Date.now()
    });

    // 1. Memory context injection
    context = await this.memory.execute(context, { action: 'fetch_context' });

    // 2. Planning phase
    context = await this.planner.execute(context);

    // 3. Dispatch & Execute Plan
    context = await this.dispatcher.execute(context);

    // 4. Memory context update
    context = await this.memory.execute(context, { action: 'save_results' });

    context.traces.push({
      agent: this.name,
      reasoning: ['Completed workflow orchestration successfully'],
      confidence: 1.0,
      timestamp: Date.now()
    });

    return context;
  }
}
