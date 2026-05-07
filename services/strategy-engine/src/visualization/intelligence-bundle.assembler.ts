/**
 * Intelligence Bundle Assembler
 *
 * Combines all visualization builders into a single DemoIntelligenceBundle.
 * This is the primary payload consumed by the frontend for demo visualization.
 */

import { SharedContext } from '../models/context';
import { DemoIntelligenceBundle, DemoScenario } from '../models/visualization';
import { buildOrchestrationGraph } from './orchestration-graph.builder';
import { buildReasoningTimeline } from './reasoning-timeline.builder';
import { buildStrategyComparison } from './strategy-comparison.builder';
import { buildRetrievalExplanation } from './retrieval-explanation.builder';

export function assembleIntelligenceBundle(
  context: SharedContext,
  scenario: DemoScenario,
): DemoIntelligenceBundle {
  return {
    scenario,
    orchestrationGraph: buildOrchestrationGraph(context),
    reasoningTimeline: buildReasoningTimeline(context),
    strategyComparison: buildStrategyComparison(context),
    retrievalExplanation: buildRetrievalExplanation(context),
    rawContext: {
      workflowId: context.workflowId,
      plan: context.plan,
      results: context.results,
      metadata: context.metadata,
    },
  };
}

export function assemblePartialBundle(context: SharedContext) {
  return {
    workflowId: context.workflowId,
    orchestrationGraph: buildOrchestrationGraph(context),
    reasoningTimeline: buildReasoningTimeline(context),
    strategyComparison: buildStrategyComparison(context),
    retrievalExplanation: buildRetrievalExplanation(context),
  };
}
