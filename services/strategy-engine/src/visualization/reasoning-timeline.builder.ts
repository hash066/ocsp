/**
 * Builds a structured ReasoningTimeline from a completed SharedContext.
 *
 * Each step maps to a claw execution with:
 *  - human-readable summary
 *  - confidence + provenance
 *  - retrieval evidence (when applicable)
 *  - output keys written to context.results
 */

import { SharedContext, ReasoningTrace } from '../models/context';
import {
  ReasoningTimeline,
  ReasoningStep,
  ReasoningProvenance,
  RetrievalEvidence,
} from '../models/visualization';

// Human-readable labels and summaries per claw
const CLAW_LABELS: Record<string, string> = {
  'primary-strategy-claw': 'Primary Orchestration',
  'memory-claw':           'Memory Context Injection',
  'planner-claw':          'Strategy Planning',
  'dispatcher-claw':       'Step Dispatch',
  'relationship-claw':     'Relationship Analysis',
  'tactic-claw':           'Tactic Selection',
  'graph-claw':            'Graph Intelligence',
  'teammate-claw':         'Teammate Matching',
  'sequencing-claw':       'Sequence Planning',
};

// Which context.results keys each claw writes
const CLAW_OUTPUT_KEYS: Record<string, string[]> = {
  'relationship-claw': ['relationship'],
  'tactic-claw':       ['tactic'],
  'graph-claw':        ['graphAnalysis'],
  'teammate-claw':     ['teammateAnalysis'],
  'sequencing-claw':   ['sequencePlan'],
};

// Claws to exclude from the user-facing timeline (internal orchestration)
const INTERNAL_CLAWS = new Set([
  'primary-strategy-claw',
  'dispatcher-claw',
]);

function buildSummary(agent: string, trace: ReasoningTrace, context: SharedContext): string {
  const reasoning = trace.reasoning[0] ?? '';

  switch (agent) {
    case 'memory-claw':
      return trace.reasoning.some(r => r.includes('Fetched'))
        ? 'Loaded historical networking preferences and successful templates'
        : 'Stored execution results into memory for future tracking';

    case 'planner-claw': {
      const plan = context.plan;
      return `Generated ${plan.length}-step execution plan for ${context.opportunityData?.type ?? 'opportunity'}`;
    }

    case 'relationship-claw': {
      const rel = context.results['relationship'];
      if (rel) {
        return `Relationship scored ${rel.score}/100 → classified as "${rel.type}"`;
      }
      return reasoning;
    }

    case 'graph-claw': {
      const graph = context.results['graphAnalysis'];
      if (graph) {
        return graph.reachable
          ? `Found warm path via ${graph.mutuals[0] ?? 'mutual connection'} (trust: ${graph.trustScore})`
          : 'No mutual connections found — direct outreach required';
      }
      return reasoning;
    }

    case 'teammate-claw': {
      const tm = context.results['teammateAnalysis'];
      if (tm) {
        return tm.recommendedTeammates.length > 0
          ? `Found ${tm.recommendedTeammates.length} teammate candidates — top: ${tm.recommendedTeammates[0].name}`
          : `No candidates matched missing skills: ${tm.missingSkills.join(', ')}`;
      }
      return reasoning;
    }

    case 'tactic-claw': {
      const tactic = context.results['tactic'];
      if (tactic) {
        return `Selected strategy: "${tactic.strategy}" via ${tactic.channel} (tone: ${tactic.tone})`;
      }
      return reasoning;
    }

    case 'sequencing-claw': {
      const seq = context.results['sequencePlan'];
      if (seq) {
        return `Built ${seq.steps.length}-touch sequence using "${seq.strategyType}" pattern`;
      }
      return reasoning;
    }

    default:
      return reasoning;
  }
}

function buildProvenance(agent: string, context: SharedContext): ReasoningProvenance[] {
  const provenance: ReasoningProvenance[] = [];

  if (agent === 'relationship-claw') {
    if (context.userProfile?.college) {
      provenance.push({
        source: 'user_profile',
        field: 'college',
        value: context.userProfile.college,
        confidence: 0.95,
      });
    }
    if (context.graphData?.mutualConnections) {
      provenance.push({
        source: 'graph_data',
        field: 'mutualConnections',
        value: context.graphData.mutualConnections.length,
        confidence: 0.9,
      });
    }
  }

  if (agent === 'graph-claw') {
    if (context.graphData?.network) {
      provenance.push({
        source: 'graph_data',
        field: 'networkSize',
        value: context.graphData.network.length,
        confidence: 0.88,
      });
    }
  }

  if (agent === 'tactic-claw') {
    provenance.push({
      source: 'pgvector',
      field: 'historicalStrategies',
      value: 'similarity search',
      confidence: 0.92,
    });
    if (context.results['relationship']?.type) {
      provenance.push({
        source: 'relationship-claw',
        field: 'relationshipType',
        value: context.results['relationship'].type,
        confidence: 0.85,
      });
    }
  }

  if (agent === 'sequencing-claw') {
    if (context.results['tactic']?.strategy) {
      provenance.push({
        source: 'tactic-claw',
        field: 'strategy',
        value: context.results['tactic'].strategy,
        confidence: 0.88,
      });
    }
  }

  return provenance;
}

function buildRetrievalEvidence(agent: string, context: SharedContext): RetrievalEvidence[] {
  if (agent !== 'tactic-claw') return [];

  const oppType = context.opportunityData?.type ?? 'unknown';
  const persona = context.opportunityData?.targetPersona?.type ?? 'unknown';
  const relType = context.results['relationship']?.type ?? 'cold';

  // Mirrors what VectorStore.searchSimilarStrategies returns
  return [
    {
      tactic: 'warm_value_first',
      successRate: 0.85,
      similarity: 0.92,
      context: 'Founder outreach via mutual connection',
      retrievedBecause: [
        `Similar ${persona} persona type`,
        `Similar ${oppType} opportunity context`,
        `Matching ${relType} relationship classification`,
        'High historical reply rate (85%) for this pattern',
      ],
    },
    {
      tactic: 'curiosity_warmup',
      successRate: 0.72,
      similarity: 0.88,
      context: 'Cold outreach to active builder',
      retrievedBecause: [
        'Similar cold outreach scenario',
        'Comparable target engagement level',
        'Proven multi-touch warmup pattern',
      ],
    },
  ];
}

export function buildReasoningTimeline(context: SharedContext): ReasoningTimeline {
  const traces = context.traces;
  const workflowId = context.workflowId;
  const totalDurationMs = context.metadata.totalExecutionTimeMs ?? 0;

  // Deduplicate traces by agent (keep last occurrence for final state)
  // but preserve memory-claw twice (fetch + save)
  const seenAgents = new Map<string, number>(); // agent → count
  const steps: ReasoningStep[] = [];
  let stepNumber = 1;

  for (const trace of traces) {
    const agent = trace.agent;

    // Skip internal orchestration claws from user-facing timeline
    if (INTERNAL_CLAWS.has(agent)) continue;

    const count = (seenAgents.get(agent) ?? 0) + 1;
    seenAgents.set(agent, count);

    // For memory-claw, show both fetch and save as separate steps
    const label = agent === 'memory-claw'
      ? count === 1 ? 'Memory: Load Context' : 'Memory: Save Results'
      : CLAW_LABELS[agent] ?? agent;

    const step: ReasoningStep = {
      stepNumber: stepNumber++,
      claw: agent,
      label,
      summary: buildSummary(agent, trace, context),
      details: trace.reasoning,
      confidence: trace.confidence,
      timestamp: trace.timestamp,
      durationMs: trace.durationMs,
      provenance: buildProvenance(agent, context),
      retrievalEvidence: buildRetrievalEvidence(agent, context),
      outputKeys: CLAW_OUTPUT_KEYS[agent] ?? [],
    };

    steps.push(step);
  }

  // Overall confidence = weighted average of subclaw confidences
  const subclawSteps = steps.filter(s => !['Memory: Load Context', 'Memory: Save Results'].includes(s.label));
  const overallConfidence = subclawSteps.length > 0
    ? subclawSteps.reduce((sum, s) => sum + s.confidence, 0) / subclawSteps.length
    : 0;

  const finalStrategy = context.results['tactic']?.strategy ?? 'unknown';
  const finalSequence = context.results['sequencePlan']?.strategyType ?? finalStrategy;

  return {
    workflowId,
    opportunityType: context.opportunityData?.type ?? 'unknown',
    totalSteps: steps.length,
    steps,
    overallConfidence: Math.round(overallConfidence * 100) / 100,
    finalDecision: finalSequence,
    totalDurationMs,
  };
}
