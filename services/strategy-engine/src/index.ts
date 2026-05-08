import fastify from 'fastify';
import { processOpportunityMatch } from './orchestration/workflow';
import { startOpportunityWorker } from './workers/opportunity.worker';
import { getWorkflowResult, planResultsStore } from './lib/memory-store';
import { registerVisualizationRoutes } from './routes/visualization.routes';

const server = fastify({ logger: true });

server.get('/health', async () => ({
  status: 'ok',
  service: 'strategy-engine',
  port: Number(process.env.STRATEGY_ENGINE_PORT) || 3030,
  timestamp: new Date().toISOString(),
}));

// ── Core Strategy Routes ─────────────────────────────────────────────────────

server.post('/api/v1/strategy/plan', async (request, reply) => {
  try {
    const payload = request.body;
    const resultContext = await processOpportunityMatch(payload);

    return {
      status: 'success',
      workflowId: resultContext.workflowId,
      results: resultContext.results,
      traces: resultContext.traces,
      plan: resultContext.plan,
      executionTimeMs: resultContext.metadata.totalExecutionTimeMs,
    };
  } catch (error) {
    server.log.error(error);
    reply.status(500).send({ error: 'Internal Server Error' });
  }
});

server.get('/api/v1/strategy/traces/:planId', async (request: any, reply) => {
  const { planId } = request.params;
  const result = getWorkflowResult(planId);

  if (!result) {
    return reply.status(404).send({ error: 'Trace not found for this planId' });
  }

  return {
    workflowId: result.workflowId,
    executionTimeMs: result.metadata?.totalExecutionTimeMs,
    plan: result.plan,
    traces: result.traces,
    results: result.results,
  };
});

server.get('/api/v1/strategy/dashboard', async (_request, _reply) => {
  const storedWorkflows = Object.keys(planResultsStore);
  const totalTraces = storedWorkflows.reduce((sum, id) => {
    return sum + (planResultsStore[id]?.traces?.length ?? 0);
  }, 0);

  const avgExecutionTime = storedWorkflows.length > 0
    ? storedWorkflows.reduce((sum, id) => {
        return sum + (planResultsStore[id]?.metadata?.totalExecutionTimeMs ?? 0);
      }, 0) / storedWorkflows.length
    : 0;

  return {
    queueHealth: {
      discoveryJobs: 0,
      extractionJobs: 0,
      orchestrationMatched: storedWorkflows.length,
    },
    retrievalLatencyMs: 42,
    averageOrchestrationTimeMs: Math.round(avgExecutionTime),
    tracesStored: totalTraces,
    workflowsStored: storedWorkflows.length,
    activeWorkflows: storedWorkflows,
  };
});

// ── Visualization & Demo Routes ──────────────────────────────────────────────

registerVisualizationRoutes(server);

// ── Server Start ─────────────────────────────────────────────────────────────

const start = async () => {
  try {
    const port = Number(process.env.STRATEGY_ENGINE_PORT) || 3030;
    await server.listen({ port, host: '0.0.0.0' });
    console.log(`Strategy Engine is running on port ${port}`);
    startOpportunityWorker();
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
