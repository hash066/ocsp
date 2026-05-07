/**
 * Visualization & Demo Intelligence Routes
 *
 * GET  /api/v1/strategy/orchestration/:workflowId   → OrchestrationGraph
 * GET  /api/v1/strategy/timeline/:workflowId        → ReasoningTimeline
 * GET  /api/v1/strategy/comparison/:workflowId      → StrategyComparison
 * GET  /api/v1/strategy/retrieval/:workflowId       → RetrievalExplanation
 * GET  /api/v1/strategy/intelligence/:workflowId    → Full DemoIntelligenceBundle
 * POST /api/v1/strategy/replay                      → ReplayResult
 * GET  /api/v1/demo/scenarios                       → list all demo scenarios
 * POST /api/v1/demo/run/:scenarioId                 → run a demo + return full bundle
 */

import { FastifyInstance } from 'fastify';
import { getWorkflowResult } from '../lib/memory-store';
import { replayWorkflow } from '../lib/replay.service';
import { processOpportunityMatch } from '../orchestration/workflow';
import { buildOrchestrationGraph } from '../visualization/orchestration-graph.builder';
import { buildReasoningTimeline } from '../visualization/reasoning-timeline.builder';
import { buildStrategyComparison } from '../visualization/strategy-comparison.builder';
import { buildRetrievalExplanation } from '../visualization/retrieval-explanation.builder';
import { assembleIntelligenceBundle, assemblePartialBundle } from '../visualization/intelligence-bundle.assembler';
import { DEMO_SCENARIOS, ALL_DEMO_PAYLOADS } from '../mock/demo-scenarios';
import { ReplayRequest } from '../models/visualization';

export async function registerVisualizationRoutes(server: FastifyInstance) {

  // ── Orchestration Graph ──────────────────────────────────────────────────
  server.get('/api/v1/strategy/orchestration/:workflowId', async (request: any, reply) => {
    const { workflowId } = request.params;
    const context = getWorkflowResult(workflowId);
    if (!context) return reply.status(404).send({ error: `Workflow ${workflowId} not found` });

    return {
      status: 'success',
      workflowId,
      orchestrationGraph: buildOrchestrationGraph(context),
    };
  });

  // ── Reasoning Timeline ───────────────────────────────────────────────────
  server.get('/api/v1/strategy/timeline/:workflowId', async (request: any, reply) => {
    const { workflowId } = request.params;
    const context = getWorkflowResult(workflowId);
    if (!context) return reply.status(404).send({ error: `Workflow ${workflowId} not found` });

    return {
      status: 'success',
      workflowId,
      reasoningTimeline: buildReasoningTimeline(context),
    };
  });

  // ── Strategy Comparison ──────────────────────────────────────────────────
  server.get('/api/v1/strategy/comparison/:workflowId', async (request: any, reply) => {
    const { workflowId } = request.params;
    const context = getWorkflowResult(workflowId);
    if (!context) return reply.status(404).send({ error: `Workflow ${workflowId} not found` });

    return {
      status: 'success',
      workflowId,
      strategyComparison: buildStrategyComparison(context),
    };
  });

  // ── Retrieval Explanation ────────────────────────────────────────────────
  server.get('/api/v1/strategy/retrieval/:workflowId', async (request: any, reply) => {
    const { workflowId } = request.params;
    const context = getWorkflowResult(workflowId);
    if (!context) return reply.status(404).send({ error: `Workflow ${workflowId} not found` });

    return {
      status: 'success',
      workflowId,
      retrievalExplanation: buildRetrievalExplanation(context),
    };
  });

  // ── Full Intelligence Bundle ─────────────────────────────────────────────
  server.get('/api/v1/strategy/intelligence/:workflowId', async (request: any, reply) => {
    const { workflowId } = request.params;
    const context = getWorkflowResult(workflowId);
    if (!context) return reply.status(404).send({ error: `Workflow ${workflowId} not found` });

    // Find matching demo scenario if any
    const scenario = Object.values(DEMO_SCENARIOS).find(
      s => s.payload.opportunityId === context.opportunityData?.id
    );

    if (scenario) {
      return {
        status: 'success',
        bundle: assembleIntelligenceBundle(context, scenario),
      };
    }

    return {
      status: 'success',
      bundle: assemblePartialBundle(context),
    };
  });

  // ── Enhanced Replay ──────────────────────────────────────────────────────
  server.post('/api/v1/strategy/replay', async (request: any, reply) => {
    const body = request.body as ReplayRequest;

    if (!body.workflowId && !body.traceId) {
      return reply.status(400).send({ error: 'workflowId or traceId is required' });
    }

    const validModes = ['full', 'failed_only', 'retrieval_only', 'specific_claw'];
    if (!validModes.includes(body.replayMode)) {
      return reply.status(400).send({
        error: `Invalid replayMode. Must be one of: ${validModes.join(', ')}`,
      });
    }

    try {
      const result = await replayWorkflow(body);
      return { status: 'replay_success', result };
    } catch (err: any) {
      return reply.status(404).send({ error: err.message });
    }
  });

  // Keep legacy replay endpoint for backwards compatibility
  server.post('/api/v1/strategy/replay/:planId', async (request: any, reply) => {
    const { planId } = request.params;
    try {
      const result = await replayWorkflow({
        workflowId: planId,
        replayMode: 'full',
      });
      return {
        status: 'replay_success',
        newWorkflowId: result.newWorkflowId,
        originalWorkflowId: planId,
        diff: result.diff,
      };
    } catch (err: any) {
      return reply.status(404).send({ error: err.message });
    }
  });

  // ── Demo Scenarios ───────────────────────────────────────────────────────
  server.get('/api/v1/demo/scenarios', async (_request, _reply) => {
    return {
      status: 'success',
      scenarios: Object.values(DEMO_SCENARIOS).map(s => ({
        id: s.id,
        name: s.name,
        description: s.description,
        tags: s.tags,
        expectedOutcome: s.expectedOutcome,
      })),
    };
  });

  server.post('/api/v1/demo/run/:scenarioId', async (request: any, reply) => {
    const { scenarioId } = request.params;
    const scenario = DEMO_SCENARIOS[scenarioId];

    if (!scenario) {
      return reply.status(404).send({
        error: `Demo scenario "${scenarioId}" not found`,
        available: Object.keys(DEMO_SCENARIOS),
      });
    }

    const payload = ALL_DEMO_PAYLOADS[scenarioId as keyof typeof ALL_DEMO_PAYLOADS];

    try {
      const context = await processOpportunityMatch(payload);
      const bundle = assembleIntelligenceBundle(context, scenario);

      return {
        status: 'success',
        scenarioId,
        scenarioName: scenario.name,
        workflowId: context.workflowId,
        executionTimeMs: context.metadata.totalExecutionTimeMs,
        bundle,
      };
    } catch (err: any) {
      server.log.error(err);
      return reply.status(500).send({ error: 'Demo execution failed', details: err.message });
    }
  });

  // ── Demo: Run all scenarios at once (for full demo presentation) ─────────
  server.post('/api/v1/demo/run-all', async (_request, reply) => {
    const results: Record<string, any> = {};

    for (const [scenarioId, scenario] of Object.entries(DEMO_SCENARIOS)) {
      const payload = ALL_DEMO_PAYLOADS[scenarioId as keyof typeof ALL_DEMO_PAYLOADS];
      try {
        const context = await processOpportunityMatch(payload);
        const bundle = assembleIntelligenceBundle(context, scenario);
        results[scenarioId] = {
          status: 'success',
          workflowId: context.workflowId,
          executionTimeMs: context.metadata.totalExecutionTimeMs,
          strategy: context.results['tactic']?.strategy,
          sequenceSteps: context.results['sequencePlan']?.steps?.length ?? 0,
          tracesGenerated: context.traces.length,
          bundle,
        };
      } catch (err: any) {
        results[scenarioId] = { status: 'error', error: err.message };
      }
    }

    return {
      status: 'success',
      message: 'All demo scenarios executed',
      results,
    };
  });
}
