/**
 * Builds a structured OrchestrationGraph from a completed SharedContext.
 *
 * The graph exposes:
 *  - claw execution order with timing and status
 *  - edges showing plan dispatch, context propagation, and retrieval steps
 *  - queue transitions (inbound opportunity.matched → outbound plan.created)
 *  - retry flows derived from trace confidence drops
 */

import { SharedContext, ReasoningTrace } from '../models/context';
import {
  OrchestrationGraph,
  OrchestrationNode,
  OrchestrationEdge,
  QueueTransition,
  NodeStatus,
} from '../models/visualization';

// Maps claw names to human-readable labels and node types
const CLAW_META: Record<string, { label: string; type: OrchestrationNode['type'] }> = {
  'primary-strategy-claw': { label: 'Primary Orchestrator', type: 'claw' },
  'memory-claw':           { label: 'Memory Context',       type: 'memory' },
  'planner-claw':          { label: 'Strategy Planner',     type: 'claw' },
  'dispatcher-claw':       { label: 'Step Dispatcher',      type: 'claw' },
  'relationship-claw':     { label: 'Relationship Analyzer',type: 'claw' },
  'tactic-claw':           { label: 'Tactic Selector',      type: 'claw' },
  'graph-claw':            { label: 'Graph Intelligence',   type: 'claw' },
  'teammate-claw':         { label: 'Teammate Matcher',     type: 'claw' },
  'sequencing-claw':       { label: 'Sequence Planner',     type: 'claw' },
  'pgvector_retrieval':    { label: 'Vector Retrieval',     type: 'retrieval' },
};

// Canonical execution order for edge building
const STANDARD_FLOW = [
  'primary-strategy-claw',
  'memory-claw',
  'planner-claw',
  'dispatcher-claw',
];

const SUBCLAW_STEPS: Record<string, string> = {
  analyze_relationship:    'relationship-claw',
  select_outreach_strategy:'tactic-claw',
  search_graph:            'graph-claw',
  search_graph_teammates:  'graph-claw',
  analyze_missing_skills:  'teammate-claw',
  generate_action_plan:    'sequencing-claw',
  plan_sequence:           'sequencing-claw',
  rank_candidates:         'teammate-claw',
};

export function buildOrchestrationGraph(context: SharedContext): OrchestrationGraph {
  const traces = context.traces;
  const plan = context.plan;
  const workflowId = context.workflowId;
  const totalDurationMs = context.metadata.totalExecutionTimeMs ?? 0;

  // ── 1. Build nodes from traces ──────────────────────────────────────────
  const nodeMap = new Map<string, OrchestrationNode>();
  const executionOrder: string[] = [];

  // Group traces by agent to compute timing
  const tracesByAgent = new Map<string, ReasoningTrace[]>();
  for (const trace of traces) {
    if (!tracesByAgent.has(trace.agent)) tracesByAgent.set(trace.agent, []);
    tracesByAgent.get(trace.agent)!.push(trace);
  }

  for (const [agent, agentTraces] of tracesByAgent) {
    const first = agentTraces[0];
    const last = agentTraces[agentTraces.length - 1];
    const meta = CLAW_META[agent] ?? { label: agent, type: 'claw' as const };

    // Detect error from confidence=0 traces
    const hasError = agentTraces.some(t => t.confidence === 0);
    const status: NodeStatus = hasError ? 'error' : 'success';

    const durationMs = last.durationMs ?? (
      agentTraces.length > 1 ? last.timestamp - first.timestamp : undefined
    );

    const node: OrchestrationNode = {
      id: agent,
      label: meta.label,
      type: meta.type,
      status,
      startedAt: first.timestamp,
      completedAt: last.timestamp,
      durationMs,
      confidence: last.confidence,
      reasoning: last.reasoning.slice(0, 3), // top 3 bullets for tooltip
      retryCount: hasError ? 1 : 0,
    };

    nodeMap.set(agent, node);
    if (!executionOrder.includes(agent)) executionOrder.push(agent);
  }

  // Add retrieval node if tactic-claw ran (it always calls vectorStore)
  if (nodeMap.has('tactic-claw')) {
    const tacticTrace = tracesByAgent.get('tactic-claw')![0];
    const retrievalNode: OrchestrationNode = {
      id: 'pgvector_retrieval',
      label: 'Vector Retrieval',
      type: 'retrieval',
      status: 'success',
      startedAt: tacticTrace.timestamp,
      durationMs: 42, // representative latency
      confidence: 0.92,
      reasoning: ['Searched historical strategies by opportunity type + persona'],
    };
    nodeMap.set('pgvector_retrieval', retrievalNode);
    // Insert before tactic-claw in order
    const tacticIdx = executionOrder.indexOf('tactic-claw');
    executionOrder.splice(tacticIdx, 0, 'pgvector_retrieval');
  }

  // ── 2. Build edges ───────────────────────────────────────────────────────
  const edges: OrchestrationEdge[] = [];

  // Primary → Memory (fetch)
  if (nodeMap.has('primary-strategy-claw') && nodeMap.has('memory-claw')) {
    edges.push({
      from: 'primary-strategy-claw',
      to: 'memory-claw',
      type: 'dispatch',
      label: 'fetch_context',
      contextKeys: ['history', 'adaptiveMemoryHooks'],
    });
    edges.push({
      from: 'memory-claw',
      to: 'planner-claw',
      type: 'context_propagation',
      label: 'context injected',
      contextKeys: ['history'],
    });
  }

  // Primary → Planner
  if (nodeMap.has('planner-claw')) {
    edges.push({
      from: 'planner-claw',
      to: 'dispatcher-claw',
      type: 'plan',
      label: `plan: [${plan.join(', ')}]`,
      contextKeys: ['plan'],
    });
  }

  // Dispatcher → each subclaw (in plan order)
  for (const step of plan) {
    const subclawId = SUBCLAW_STEPS[step];
    if (subclawId && nodeMap.has(subclawId)) {
      edges.push({
        from: 'dispatcher-claw',
        to: subclawId,
        type: 'dispatch',
        label: `step: ${step}`,
      });
    }
  }

  // Retrieval edge: tactic-claw → pgvector → tactic-claw
  if (nodeMap.has('pgvector_retrieval') && nodeMap.has('tactic-claw')) {
    edges.push({
      from: 'tactic-claw',
      to: 'pgvector_retrieval',
      type: 'retrieval',
      label: 'similarity search',
    });
    edges.push({
      from: 'pgvector_retrieval',
      to: 'tactic-claw',
      type: 'retrieval',
      label: 'historical strategies',
      contextKeys: ['retrievedStrategies'],
    });
  }

  // Context propagation between subclaws (relationship → tactic → sequencing)
  const subclawChain = plan
    .map(step => SUBCLAW_STEPS[step])
    .filter((id): id is string => !!id && nodeMap.has(id));

  for (let i = 0; i < subclawChain.length - 1; i++) {
    const from = subclawChain[i];
    const to = subclawChain[i + 1];
    if (from !== to) {
      edges.push({
        from,
        to,
        type: 'context_propagation',
        label: 'results propagated',
        contextKeys: ['results'],
      });
    }
  }

  // Memory save at end
  if (nodeMap.has('memory-claw')) {
    const lastSubclaw = subclawChain[subclawChain.length - 1] ?? 'dispatcher-claw';
    edges.push({
      from: lastSubclaw,
      to: 'memory-claw',
      type: 'context_propagation',
      label: 'save_results',
      contextKeys: ['results', 'traces'],
    });
  }

  // Retry edges for error nodes
  for (const node of nodeMap.values()) {
    if (node.status === 'error' && node.retryCount && node.retryCount > 0) {
      edges.push({
        from: node.id,
        to: node.id,
        type: 'retry',
        label: `retry (${node.retryCount}x)`,
      });
    }
  }

  // ── 3. Queue transitions ─────────────────────────────────────────────────
  const queueTransitions: QueueTransition[] = [
    {
      queue: 'opportunity.matched',
      direction: 'inbound',
      timestamp: context.metadata.startTime,
      payload: {
        opportunityId: context.opportunityData?.id,
        opportunityType: context.opportunityData?.type,
        userId: context.userProfile?.id,
      },
    },
    {
      queue: 'plan.created',
      direction: 'outbound',
      timestamp: context.metadata.startTime + totalDurationMs,
      payload: {
        workflowId,
        strategy: context.results['tactic']?.strategy,
        planSteps: plan.length,
      },
    },
  ];

  // ── 4. Determine overall status ──────────────────────────────────────────
  const hasErrors = [...nodeMap.values()].some(n => n.status === 'error');
  const status: OrchestrationGraph['status'] = hasErrors ? 'partial' : 'completed';

  return {
    workflowId,
    traceId: context.metadata.traceId,
    nodes: [...nodeMap.values()],
    edges,
    executionOrder,
    totalDurationMs,
    status,
    queueTransitions,
  };
}
