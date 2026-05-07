/**
 * Visualization models for orchestration graph, reasoning timeline,
 * strategy comparison, retrieval explanation, and replay payloads.
 *
 * These types are the contract between the strategy-engine API and
 * any frontend / demo consumer.
 */

// ─── Orchestration Graph ────────────────────────────────────────────────────

export type NodeStatus = 'pending' | 'running' | 'success' | 'error' | 'skipped';
export type EdgeType = 'plan' | 'dispatch' | 'retrieval' | 'retry' | 'context_propagation';

export interface OrchestrationNode {
  id: string;           // e.g. "planner-claw"
  label: string;        // human-readable name
  type: 'claw' | 'queue' | 'retrieval' | 'memory';
  status: NodeStatus;
  startedAt?: number;   // epoch ms
  completedAt?: number;
  durationMs?: number;
  confidence?: number;
  reasoning?: string[]; // short reasoning bullets for tooltip
  retryCount?: number;
}

export interface OrchestrationEdge {
  from: string;         // node id
  to: string;          // node id
  type: EdgeType;
  label?: string;       // e.g. "plan step: analyze_relationship"
  contextKeys?: string[]; // which context fields were propagated
}

export interface OrchestrationGraph {
  workflowId: string;
  traceId?: string;
  nodes: OrchestrationNode[];
  edges: OrchestrationEdge[];
  executionOrder: string[]; // ordered node ids
  totalDurationMs: number;
  status: 'running' | 'completed' | 'failed' | 'partial';
  queueTransitions: QueueTransition[];
}

export interface QueueTransition {
  queue: string;        // e.g. "opportunity.matched"
  direction: 'inbound' | 'outbound';
  timestamp: number;
  payload?: Record<string, any>;
}

// ─── Reasoning Timeline ──────────────────────────────────────────────────────

export interface ReasoningStep {
  stepNumber: number;
  claw: string;         // e.g. "graph-claw"
  label: string;        // e.g. "Graph Analysis"
  summary: string;      // one-line human summary
  details: string[];    // full reasoning bullets
  confidence: number;   // 0–1
  timestamp: number;    // epoch ms
  durationMs?: number;
  provenance?: ReasoningProvenance[];
  retrievalEvidence?: RetrievalEvidence[];
  outputKeys?: string[]; // which context.results keys were written
}

export interface ReasoningProvenance {
  source: string;       // e.g. "pgvector", "graph_data", "user_profile"
  field: string;        // e.g. "mutualConnections"
  value: any;
  confidence: number;
}

export interface RetrievalEvidence {
  tactic: string;
  successRate: number;
  similarity: number;
  context: string;
  retrievedBecause: string[]; // human-readable retrieval reasons
}

export interface ReasoningTimeline {
  workflowId: string;
  opportunityType: string;
  totalSteps: number;
  steps: ReasoningStep[];
  overallConfidence: number;
  finalDecision: string;
  totalDurationMs: number;
}

// ─── Strategy Comparison ─────────────────────────────────────────────────────

export interface StrategyCandidate {
  id: string;
  name: string;         // e.g. "value_first_warmup"
  displayName: string;  // e.g. "Value-First Warmup"
  description: string;
  expectedTrust: number;        // 0–100
  estimatedReplyProbability: number; // 0–1
  historicalSuccessRate: number;     // 0–1
  steps: StrategyStep[];
  pros: string[];
  cons: string[];
  bestFor: string[];    // persona types / relationship types
  score: number;        // composite score 0–100
  isSelected: boolean;
}

export interface StrategyStep {
  day: number;
  action: string;
  details: string;
  channel?: string;
}

export interface StrategyComparison {
  workflowId: string;
  candidates: StrategyCandidate[];
  selectedStrategyId: string;
  selectionReasoning: string[];
  contextFactors: {
    relationshipType: string;
    personaType: string;
    opportunityType: string;
    trustScore: number;
    hasMutualConnections: boolean;
  };
}

// ─── Retrieval Explanation ───────────────────────────────────────────────────

export interface RetrievalExplanation {
  workflowId: string;
  retrievedStrategies: ExplainedRetrieval[];
  queryContext: {
    opportunityType: string;
    personaType: string;
    relationshipType: string;
    embeddingDimensions?: number;
  };
  totalCandidatesSearched: number;
  retrievalLatencyMs: number;
}

export interface ExplainedRetrieval {
  rank: number;
  tactic: string;
  displayName: string;
  similarity: number;   // cosine similarity 0–1
  successRate: number;
  retrievedBecause: string[];   // human-readable retrieval reason labels
  retrievalReasons?: RetrievalReason[]; // full detail with weights + evidence
  historicalContext: string;
  wasUsed: boolean;     // whether this influenced the final strategy
}

export interface RetrievalReason {
  factor: string;       // e.g. "similar_founder_persona"
  label: string;        // e.g. "Similar founder persona"
  weight: number;       // contribution to similarity 0–1
  evidence: string;     // e.g. "Both targets are early-stage founders"
}

// ─── Live Replay ─────────────────────────────────────────────────────────────

export interface ReplayRequest {
  traceId?: string;
  workflowId?: string;
  replayMode: 'full' | 'failed_only' | 'retrieval_only' | 'specific_claw';
  targetClaw?: string;  // for specific_claw mode
  overrides?: Record<string, any>; // optional input overrides
}

export interface ReplayResult {
  originalWorkflowId: string;
  newWorkflowId: string;
  replayMode: string;
  diff: ReplayDiff;
  orchestrationGraph: OrchestrationGraph;
  reasoningTimeline: ReasoningTimeline;
  strategyComparison: StrategyComparison;
  retrievalExplanation: RetrievalExplanation;
}

export interface ReplayDiff {
  changedSteps: string[];
  newConfidences: Record<string, number>;
  strategyChanged: boolean;
  previousStrategy?: string;
  newStrategy?: string;
  notes: string[];
}

// ─── Demo Scenario ───────────────────────────────────────────────────────────

export interface DemoScenario {
  id: string;
  name: string;
  description: string;
  tags: string[];
  payload: any;
  expectedOutcome: {
    strategy: string;
    sequenceLength: number;
    highlights: string[];
  };
}

export interface DemoIntelligenceBundle {
  scenario: DemoScenario;
  orchestrationGraph: OrchestrationGraph;
  reasoningTimeline: ReasoningTimeline;
  strategyComparison: StrategyComparison;
  retrievalExplanation: RetrievalExplanation;
  rawContext: any; // full SharedContext for debugging
}
