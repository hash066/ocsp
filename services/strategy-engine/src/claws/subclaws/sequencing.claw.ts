import { BaseClaw, SharedContext } from '../../models/context';
import { telemetry } from '../../lib/telemetry';

export class SequencingClaw implements BaseClaw {
  name = 'sequencing-claw';

  async execute(context: SharedContext): Promise<SharedContext> {
    const span = telemetry.startSpan('sequencing-claw-execution');
    const relationshipType = context.results['relationship']?.type || 'cold';
    const persona = context.opportunityData?.targetPersona?.type || 'unknown';
    
    const steps: any[] = [];
    const reasoning: string[] = [];
    let strategyType = 'multi-touch_relationship';

    const selectedStrategy = context.results['tactic']?.strategy;
    const hasMutuals = (context.results['graphAnalysis']?.mutuals?.length ?? 0) > 0;
    const mutual = context.results['graphAnalysis']?.mutuals?.[0] ?? 'mutual connection';

    if (selectedStrategy === 'warm_intro' || (hasMutuals && relationshipType !== 'cold')) {
      strategyType = 'warm_intro';
      steps.push({ day: 1, action: 'contact_mutual', details: `Ask ${mutual} for a warm introduction`, channel: 'Direct message' });
      steps.push({ day: 3, action: 'send_intro_dm', details: 'Send DM referencing the introduction', channel: 'LinkedIn DM' });
      steps.push({ day: 6, action: 'follow_up', details: 'Value-add follow-up with relevant insight', channel: 'LinkedIn DM' });
      reasoning.push(`Warm intro path detected via ${mutual}. Sequencing through mutual connection.`);
    } else if (relationshipType === 'warm') {
      strategyType = 'direct_outreach';
      steps.push({ day: 1, action: 'send_dm', details: 'Direct message mentioning shared context', channel: 'LinkedIn DM' });
      steps.push({ day: 3, action: 'follow_up', details: 'Value-add follow up if no response', channel: 'LinkedIn DM' });
      reasoning.push('Warm relationship detected. Proceeding with immediate direct outreach.');
    } else if (selectedStrategy === 'collaborative_builder' || persona === 'builder') {
      strategyType = 'collaborative_builder';
      steps.push({ day: 1, action: 'send_dm', details: 'Casual DM highlighting complementary skills and shared builder context', channel: 'LinkedIn DM' });
      steps.push({ day: 3, action: 'share_project', details: 'Share relevant project or GitHub link as proof of work', channel: 'LinkedIn DM' });
      reasoning.push('Builder persona detected. Applying collaborative outreach with skill framing.');
    } else if (persona === 'founder') {
      strategyType = 'value_first_warmup';
      steps.push({ day: 1, action: 'like_post', details: 'Engage with recent startup post', channel: 'LinkedIn' });
      steps.push({ day: 2, action: 'insightful_comment', details: 'Leave high-signal comment on execution', channel: 'LinkedIn' });
      steps.push({ day: 4, action: 'send_dm', details: 'Concise DM with proof of work', channel: 'LinkedIn DM' });
      steps.push({ day: 7, action: 'follow_up', details: 'Share relevant resource if no response', channel: 'LinkedIn DM' });
      reasoning.push('Cold founder outreach detected. Applying value-first warmup sequence.');
    } else {
      strategyType = 'curiosity_warmup';
      steps.push({ day: 1, action: 'profile_view', details: 'View profile to trigger notification', channel: 'LinkedIn' });
      steps.push({ day: 2, action: 'send_connection', details: 'Connect with customized note', channel: 'LinkedIn' });
      steps.push({ day: 5, action: 'send_dm', details: 'Ask thoughtful question related to their work', channel: 'LinkedIn DM' });
      reasoning.push('Cold general outreach detected. Applying standard curiosity warmup.');
    }

    context.results['sequencePlan'] = {
      steps,
      timing: steps.map(s => s.day),
      strategyType
    };

    context.traces.push({
      agent: this.name,
      reasoning,
      confidence: 0.95,
      timestamp: Date.now()
    });

    span.end('success', { stepsCount: steps.length });
    return context;
  }
}
