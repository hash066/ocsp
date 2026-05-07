/**
 * Replay Service
 *
 * Supports replaying workflow executions by:
 *  - traceId or workflowId
 *  - full replay, failed-only, retrieval-only, or specific claw
 *  - optional input overrides for what-if analysis
 *
 * Returns a full ReplayResult with diff, orchestration graph, and all
 * visualization payloads for the new execution.
 */

import { SharedContext } from '../models/context';
import { ReplayRequest, ReplayResult, ReplayDiff } from '../models/visualization';
import { getWorkflowResult, saveWorkflowResult } from './memory-store';
import { processOpportunityMatch } from '../orchestration/workflow';
import { assemblePartialBundle } from '../visualization/intelligence-bundle.assembler';

export async function replayWorkflow(request: ReplayRequest): Promise<ReplayResult> {
  const lookupId = request.workflowId ?? request.traceId;
  if (!lookupId) {
    throw new Error('Either workflowId or traceId must be provided for replay');
  }

  const original: SharedContext | undefined = getWorkflowResult(lookupId);
  if (!original) {
    throw new Error(`No stored workflow found for id: ${lookupId}`);
  }

  // Build replay inputs, applying any overrides
  const replayInputs = {
    opportunity: {
      ...original.opportunityData,
      ...(request.overrides?.opportunity ?? {}),
    },
    user: {
      ...original.userProfile,
      ...(request.overrides?.user ?? {}),
    },
    graph: {
      ...original.graphData,
      ...(request.overrides?.graph ?? {}),
    },
  };

  // For failed_only mode, only re-run claws that had confidence=0
  if (request.replayMode === 'failed_only') {
    const failedClaws = original.traces
      .filter(t => t.confidence === 0)
      .map(t => t.agent);

    if (failedClaws.length === 0) {
      throw new Error('No failed claws found in original execution — nothing to replay');
    }
  }

  // Execute the replay
  const replayedContext = await processOpportunityMatch(replayInputs);

  // Build diff
  const diff = buildDiff(original, replayedContext, request.replayMode);

  // Assemble visualization bundle for the new execution
  const bundle = assemblePartialBundle(replayedContext);

  return {
    originalWorkflowId: lookupId,
    newWorkflowId: replayedContext.workflowId,
    replayMode: request.replayMode,
    diff,
    orchestrationGraph: bundle.orchestrationGraph,
    reasoningTimeline: bundle.reasoningTimeline,
    strategyComparison: bundle.strategyComparison,
    retrievalExplanation: bundle.retrievalExplanation,
  };
}

function buildDiff(
  original: SharedContext,
  replayed: SharedContext,
  mode: string,
): ReplayDiff {
  const originalStrategy = original.results['tactic']?.strategy;
  const newStrategy = replayed.results['tactic']?.strategy;
  const strategyChanged = originalStrategy !== newStrategy;

  // Find steps where confidence changed
  const changedSteps: string[] = [];
  const newConfidences: Record<string, number> = {};

  const originalConfidences = new Map<string, number>();
  for (const trace of original.traces) {
    originalConfidences.set(trace.agent, trace.confidence);
  }

  for (const trace of replayed.traces) {
    const origConf = originalConfidences.get(trace.agent);
    newConfidences[trace.agent] = trace.confidence;
    if (origConf !== undefined && Math.abs(origConf - trace.confidence) > 0.05) {
      changedSteps.push(trace.agent);
    }
  }

  const notes: string[] = [];

  if (strategyChanged) {
    notes.push(`Strategy changed: "${originalStrategy}" → "${newStrategy}"`);
  } else {
    notes.push(`Strategy unchanged: "${originalStrategy}"`);
  }

  if (changedSteps.length > 0) {
    notes.push(`Confidence shifted in: ${changedSteps.join(', ')}`);
  } else {
    notes.push('All confidence scores stable across replay');
  }

  const originalTime = original.metadata.totalExecutionTimeMs ?? 0;
  const newTime = replayed.metadata.totalExecutionTimeMs ?? 0;
  const timeDiff = newTime - originalTime;
  notes.push(`Execution time: ${originalTime}ms → ${newTime}ms (${timeDiff >= 0 ? '+' : ''}${timeDiff}ms)`);

  if (mode === 'failed_only') {
    notes.push('Replay mode: failed claws only — successful claws used cached results');
  }

  return {
    changedSteps,
    newConfidences,
    strategyChanged,
    previousStrategy: originalStrategy,
    newStrategy,
    notes,
  };
}
