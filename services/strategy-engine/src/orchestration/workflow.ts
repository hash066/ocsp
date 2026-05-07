import { PrimaryClaw } from '../claws/primary.claw';
import { PlannerClaw } from '../claws/planner.claw';
import { DispatcherClaw } from '../claws/dispatcher.claw';
import { MemoryClaw } from '../claws/memory.claw';
import { RelationshipClaw } from '../claws/subclaws/relationship.claw';
import { TacticClaw } from '../claws/subclaws/tactic.claw';
import { GraphClaw } from '../claws/subclaws/graph.claw';
import { TeammateClaw } from '../claws/subclaws/teammate.claw';
import { SequencingClaw } from '../claws/subclaws/sequencing.claw';
import { SharedContext } from '../models/context';
import { saveWorkflowResult } from '../lib/memory-store';

export async function processOpportunityMatch(payload: any) {
  // Initialize Claws
  const planner = new PlannerClaw();
  const memory = new MemoryClaw();
  const subclaws = {
    'relationship': new RelationshipClaw(),
    'tactic': new TacticClaw(),
    'graph': new GraphClaw(),
    'teammate': new TeammateClaw(),
    'sequencing': new SequencingClaw()
  };
  const dispatcher = new DispatcherClaw(subclaws);
  
  const primary = new PrimaryClaw(planner, dispatcher, memory);

  // Initialize shared context
  const context: SharedContext = {
    workflowId: `wf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    opportunityData: payload.opportunity || {},
    userProfile: payload.user || {},
    graphData: payload.graph || {},
    history: [],
    traces: [],
    currentState: 'initialized',
    plan: [],
    results: {},
    metadata: {
      startTime: Date.now(),
      guardrailsPassed: true,
    }
  };

  // Run orchestration
  const finalContext = await primary.execute(context);
  
  finalContext.metadata.totalExecutionTimeMs = Date.now() - finalContext.metadata.startTime;

  // Save for trace observability
  saveWorkflowResult(finalContext.workflowId, finalContext);

  // Here we would emit to BullMQ or an event bus: "plan.created"
  console.log('Orchestration finished. Emitting plan.created event.');
  
  return finalContext;
}
