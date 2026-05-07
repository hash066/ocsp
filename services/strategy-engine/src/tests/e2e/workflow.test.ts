/**
 * E2E Workflow Tests — covers orchestration, visualization, and demo scenarios.
 *
 * Run with: npx ts-node src/tests/e2e/workflow.test.ts
 */

import { processOpportunityMatch } from '../../orchestration/workflow';
import {
  hackathonDemoPayload,
  founderDemoPayload,
  referralDemoPayload,
  hackathonDemoScenario,
  founderDemoScenario,
  referralDemoScenario,
} from '../../mock/demo-scenarios';
import { buildOrchestrationGraph } from '../../visualization/orchestration-graph.builder';
import { buildReasoningTimeline } from '../../visualization/reasoning-timeline.builder';
import { buildStrategyComparison } from '../../visualization/strategy-comparison.builder';
import { buildRetrievalExplanation } from '../../visualization/retrieval-explanation.builder';
import { assembleIntelligenceBundle } from '../../visualization/intelligence-bundle.assembler';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
}

function section(title: string) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('─'.repeat(60));
}

// ─── Tests ───────────────────────────────────────────────────────────────────

async function runEndToEndTests() {
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║     OpenClaw Intelligence Visualization — E2E Tests      ║');
  console.log('╚══════════════════════════════════════════════════════════╝');

  // ── Demo 1: Hackathon Teammate Discovery ──────────────────────────────────
  section('DEMO 1: Hackathon Teammate Discovery');

  const ctx1 = await processOpportunityMatch(hackathonDemoPayload);
  console.log(`✓ Workflow ID:        ${ctx1.workflowId}`);
  console.log(`✓ Execution Time:     ${ctx1.metadata.totalExecutionTimeMs}ms`);
  console.log(`✓ Plan Steps:         ${ctx1.plan.join(' → ')}`);
  console.log(`✓ Traces Generated:   ${ctx1.traces.length}`);
  console.log(`✓ Strategy:           ${ctx1.results['tactic']?.strategy}`);
  console.log(`✓ Sequence Type:      ${ctx1.results['sequencePlan']?.strategyType}`);
  console.log(`✓ Missing Skills:     ${ctx1.results['teammateAnalysis']?.missingSkills?.join(', ')}`);
  console.log(`✓ Top Teammate:       ${ctx1.results['teammateAnalysis']?.recommendedTeammates?.[0]?.name}`);

  assert(ctx1.workflowId.startsWith('wf_'), 'workflowId should start with wf_');
  assert(ctx1.traces.length > 0, 'should have traces');
  assert(ctx1.results['teammateAnalysis'] !== undefined, 'should have teammate analysis');

  // Orchestration graph
  const graph1 = buildOrchestrationGraph(ctx1);
  console.log(`\n  Orchestration Graph:`);
  console.log(`  ✓ Nodes: ${graph1.nodes.length} (${graph1.nodes.map(n => n.label).join(', ')})`);
  console.log(`  ✓ Edges: ${graph1.edges.length}`);
  console.log(`  ✓ Status: ${graph1.status}`);
  console.log(`  ✓ Queue transitions: ${graph1.queueTransitions.map(q => `${q.direction}:${q.queue}`).join(', ')}`);

  assert(graph1.nodes.length > 0, 'graph should have nodes');
  assert(graph1.edges.length > 0, 'graph should have edges');
  assert(graph1.queueTransitions.length === 2, 'should have inbound + outbound queue transitions');

  // Reasoning timeline
  const timeline1 = buildReasoningTimeline(ctx1);
  console.log(`\n  Reasoning Timeline:`);
  timeline1.steps.forEach(s => {
    console.log(`  Step ${s.stepNumber}: [${s.claw}] ${s.summary} (confidence: ${s.confidence})`);
  });
  console.log(`  ✓ Overall confidence: ${timeline1.overallConfidence}`);
  console.log(`  ✓ Final decision: ${timeline1.finalDecision}`);

  assert(timeline1.steps.length > 0, 'timeline should have steps');
  assert(timeline1.overallConfidence > 0, 'overall confidence should be positive');

  // Strategy comparison
  const comparison1 = buildStrategyComparison(ctx1);
  console.log(`\n  Strategy Comparison:`);
  comparison1.candidates.forEach(c => {
    const marker = c.isSelected ? '★ SELECTED' : '  ';
    console.log(`  ${marker} ${c.displayName}: score=${c.score}, reply=${Math.round(c.estimatedReplyProbability * 100)}%, success=${Math.round(c.historicalSuccessRate * 100)}%`);
  });
  console.log(`  ✓ Selection reasoning: ${comparison1.selectionReasoning[0]}`);

  assert(comparison1.candidates.length >= 2, 'should have at least 2 strategy candidates');
  assert(comparison1.candidates.some(c => c.isSelected), 'one candidate should be selected');

  // Retrieval explanation
  const retrieval1 = buildRetrievalExplanation(ctx1);
  console.log(`\n  Retrieval Explanation:`);
  retrieval1.retrievedStrategies.forEach(r => {
    console.log(`  Rank ${r.rank}: ${r.displayName} (similarity: ${r.similarity}, success: ${r.successRate})`);
    r.retrievedBecause.forEach(reason => console.log(`    → ${reason}`));
  });

  assert(retrieval1.retrievedStrategies.length > 0, 'should have retrieved strategies');
  assert(retrieval1.retrievedStrategies[0].retrievedBecause.length > 0, 'should have retrieval reasons');

  // Full bundle
  const bundle1 = assembleIntelligenceBundle(ctx1, hackathonDemoScenario);
  assert(bundle1.orchestrationGraph !== undefined, 'bundle should have orchestration graph');
  assert(bundle1.reasoningTimeline !== undefined, 'bundle should have reasoning timeline');
  assert(bundle1.strategyComparison !== undefined, 'bundle should have strategy comparison');
  assert(bundle1.retrievalExplanation !== undefined, 'bundle should have retrieval explanation');
  console.log(`\n  ✓ Full intelligence bundle assembled`);

  // ── Demo 2: Founder Outreach ──────────────────────────────────────────────
  section('DEMO 2: Founder Outreach (Retrieval-Augmented)');

  const ctx2 = await processOpportunityMatch(founderDemoPayload);
  console.log(`✓ Workflow ID:        ${ctx2.workflowId}`);
  console.log(`✓ Execution Time:     ${ctx2.metadata.totalExecutionTimeMs}ms`);
  console.log(`✓ Plan Steps:         ${ctx2.plan.join(' → ')}`);
  console.log(`✓ Strategy:           ${ctx2.results['tactic']?.strategy}`);
  console.log(`✓ Tone:               ${ctx2.results['tactic']?.tone}`);
  console.log(`✓ Relationship Type:  ${ctx2.results['relationship']?.type}`);
  console.log(`✓ Sequence Steps:     ${ctx2.results['sequencePlan']?.steps?.length}`);

  const timeline2 = buildReasoningTimeline(ctx2);
  console.log(`\n  Reasoning Timeline:`);
  timeline2.steps.forEach(s => {
    console.log(`  Step ${s.stepNumber}: [${s.claw}] ${s.summary}`);
    if (s.retrievalEvidence?.length) {
      s.retrievalEvidence.forEach(e => {
        console.log(`    ↳ Retrieved: "${e.tactic}" (similarity: ${e.similarity}, success: ${e.successRate})`);
        e.retrievedBecause.forEach(r => console.log(`      • ${r}`));
      });
    }
  });

  const comparison2 = buildStrategyComparison(ctx2);
  console.log(`\n  Strategy Comparison:`);
  comparison2.candidates.forEach(c => {
    const marker = c.isSelected ? '★ SELECTED' : '  ';
    console.log(`  ${marker} ${c.displayName}: score=${c.score}`);
  });
  console.log(`  ✓ Why selected: ${comparison2.selectionReasoning.join(' | ')}`);

  assert(ctx2.results['tactic'] !== undefined, 'should have tactic result');
  assert(ctx2.results['sequencePlan'] !== undefined, 'should have sequence plan');

  // ── Demo 3: Referral Discovery ────────────────────────────────────────────
  section('DEMO 3: Referral Discovery (Alumni Graph)');

  const ctx3 = await processOpportunityMatch(referralDemoPayload);
  console.log(`✓ Workflow ID:        ${ctx3.workflowId}`);
  console.log(`✓ Execution Time:     ${ctx3.metadata.totalExecutionTimeMs}ms`);
  console.log(`✓ Plan Steps:         ${ctx3.plan.join(' → ')}`);
  console.log(`✓ Strategy:           ${ctx3.results['tactic']?.strategy}`);
  console.log(`✓ Relationship Type:  ${ctx3.results['relationship']?.type}`);
  console.log(`✓ Graph Reachable:    ${ctx3.results['graphAnalysis']?.reachable}`);
  console.log(`✓ Best Path:          ${ctx3.results['graphAnalysis']?.bestPath?.join(' → ')}`);
  console.log(`✓ Trust Score:        ${ctx3.results['graphAnalysis']?.trustScore}`);

  const graph3 = buildOrchestrationGraph(ctx3);
  console.log(`\n  Orchestration Graph:`);
  console.log(`  Execution order: ${graph3.executionOrder.join(' → ')}`);

  const bundle3 = assembleIntelligenceBundle(ctx3, referralDemoScenario);
  console.log(`\n  ✓ Full intelligence bundle assembled`);
  console.log(`  ✓ Strategy comparison candidates: ${bundle3.strategyComparison.candidates.length}`);
  console.log(`  ✓ Retrieval strategies: ${bundle3.retrievalExplanation.retrievedStrategies.length}`);

  assert(ctx3.results['graphAnalysis']?.reachable === true, 'graph should be reachable via mutual');
  assert(ctx3.results['graphAnalysis']?.trustScore > 0, 'trust score should be positive');

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║              ALL E2E TESTS PASSED ✓                      ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  console.log('API Endpoints available:');
  console.log('  POST /api/v1/strategy/plan                    → run orchestration');
  console.log('  GET  /api/v1/strategy/traces/:workflowId      → raw traces');
  console.log('  GET  /api/v1/strategy/orchestration/:id       → orchestration graph');
  console.log('  GET  /api/v1/strategy/timeline/:id            → reasoning timeline');
  console.log('  GET  /api/v1/strategy/comparison/:id          → strategy comparison');
  console.log('  GET  /api/v1/strategy/retrieval/:id           → retrieval explanation');
  console.log('  GET  /api/v1/strategy/intelligence/:id        → full intelligence bundle');
  console.log('  POST /api/v1/strategy/replay                  → replay with diff');
  console.log('  GET  /api/v1/demo/scenarios                   → list demo scenarios');
  console.log('  POST /api/v1/demo/run/:scenarioId             → run demo scenario');
  console.log('  POST /api/v1/demo/run-all                     → run all demos\n');
}

if (require.main === module) {
  runEndToEndTests().catch(err => {
    console.error('\n✗ E2E TEST FAILED:', err.message);
    console.error(err.stack);
    process.exit(1);
  });
}
