export interface Provenance {
  source: string;
  timestamp: string;
  confidence: number;
  originClaw: string;
}

export interface ReasoningTrace {
  agent: string;
  reasoning: string[];
  confidence: number;
  timestamp: number;
  durationMs?: number;
  provenance?: Provenance[];
}

export interface AdaptiveMemoryHook {
  tacticId: string;
  successScore: number;
  replyRate: number;
  historicalContext: any;
}

export interface SharedContext {
  workflowId: string;
  opportunityData: any;
  userProfile: any;
  graphData: any;
  history: any[];
  traces: ReasoningTrace[];
  currentState: string;
  plan: string[];
  results: Record<string, any>;
  metadata: {
    startTime: number;
    totalExecutionTimeMs?: number;
    adaptiveMemoryHooks?: AdaptiveMemoryHook[];
    guardrailsPassed: boolean;
    traceId?: string; // For Langfuse/OTel
  };
}

export interface BaseClaw {
  name: string;
  execute(context: SharedContext, payload?: any): Promise<SharedContext>;
}
