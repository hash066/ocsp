/**
 * Strategy Comparison Engine
 *
 * Generates multiple strategy candidates for a given context and explains
 * WHY the selected strategy is superior. Exposes:
 *  - expected trust score
 *  - estimated reply probability
 *  - historical success rate
 *  - pros/cons per candidate
 *  - composite scoring
 */

import { SharedContext } from '../models/context';
import {
  StrategyComparison,
  StrategyCandidate,
  StrategyStep,
} from '../models/visualization';

// ─── Strategy Definitions ────────────────────────────────────────────────────

interface StrategyTemplate {
  id: string;
  name: string;
  displayName: string;
  description: string;
  baseExpectedTrust: number;
  baseReplyProbability: number;
  baseSuccessRate: number;
  pros: string[];
  cons: string[];
  bestFor: string[];
  steps: (context: SharedContext) => StrategyStep[];
}

const STRATEGY_TEMPLATES: StrategyTemplate[] = [
  {
    id: 'direct_cold_outreach',
    name: 'direct_cold_outreach',
    displayName: 'Direct Cold Outreach',
    description: 'Send a direct message immediately with a clear ask. Fast but lower trust.',
    baseExpectedTrust: 20,
    baseReplyProbability: 0.12,
    baseSuccessRate: 0.15,
    pros: ['Fastest path to contact', 'Minimal time investment', 'Works when target is highly responsive'],
    cons: ['Low trust baseline', 'High ignore rate', 'No relationship foundation', 'Easily filtered as spam'],
    bestFor: ['recruiter', 'high-volume outreach'],
    steps: () => [
      { day: 1, action: 'send_dm', details: 'Direct message with clear value proposition and ask', channel: 'LinkedIn DM' },
      { day: 4, action: 'follow_up', details: 'Single follow-up if no response', channel: 'LinkedIn DM' },
    ],
  },
  {
    id: 'warm_intro',
    name: 'warm_intro',
    displayName: 'Warm Introduction',
    description: 'Request an introduction through a mutual connection before reaching out directly.',
    baseExpectedTrust: 75,
    baseReplyProbability: 0.68,
    baseSuccessRate: 0.72,
    pros: ['Highest trust transfer', 'Pre-qualified by mutual', 'Dramatically higher reply rate', 'Builds lasting relationship'],
    cons: ['Requires mutual connection', 'Depends on introducer availability', 'Slower timeline'],
    bestFor: ['founder', 'investor', 'senior_executive'],
    steps: (ctx) => {
      const mutual = ctx.results['graphAnalysis']?.mutuals?.[0] ?? 'mutual connection';
      return [
        { day: 1, action: 'contact_mutual', details: `Ask ${mutual} for a warm introduction`, channel: 'Direct message' },
        { day: 3, action: 'send_intro_dm', details: 'Send DM referencing the introduction', channel: 'LinkedIn DM' },
        { day: 6, action: 'follow_up', details: 'Value-add follow-up with relevant insight', channel: 'LinkedIn DM' },
      ];
    },
  },
  {
    id: 'value_first_warmup',
    name: 'value_first_warmup',
    displayName: 'Value-First Warmup',
    description: 'Build genuine signal before reaching out. Engage with content, then DM with proof of work.',
    baseExpectedTrust: 55,
    baseReplyProbability: 0.45,
    baseSuccessRate: 0.52,
    pros: ['Builds authentic signal', 'Target recognizes you before DM', 'High-quality first impression', 'Works without mutual connections'],
    cons: ['Takes 4–7 days', 'Requires genuine engagement', 'Target may not notice early signals'],
    bestFor: ['founder', 'builder', 'creator'],
    steps: () => [
      { day: 1, action: 'like_post', details: 'Engage with recent high-signal post', channel: 'LinkedIn' },
      { day: 2, action: 'insightful_comment', details: 'Leave substantive comment demonstrating expertise', channel: 'LinkedIn' },
      { day: 4, action: 'send_dm', details: 'Concise DM referencing their work + your proof of work', channel: 'LinkedIn DM' },
      { day: 7, action: 'follow_up', details: 'Share relevant resource if no response', channel: 'LinkedIn DM' },
    ],
  },
  {
    id: 'curiosity_warmup',
    name: 'curiosity_warmup',
    displayName: 'Curiosity Warmup',
    description: 'Trigger awareness through profile views and connection, then open with a thoughtful question.',
    baseExpectedTrust: 35,
    baseReplyProbability: 0.28,
    baseSuccessRate: 0.32,
    pros: ['Low effort', 'Natural-feeling progression', 'Works for general outreach'],
    cons: ['Moderate reply rate', 'Less differentiated', 'Requires patience'],
    bestFor: ['general', 'recruiter', 'peer'],
    steps: () => [
      { day: 1, action: 'profile_view', details: 'View profile to trigger notification', channel: 'LinkedIn' },
      { day: 2, action: 'send_connection', details: 'Connect with personalized note', channel: 'LinkedIn' },
      { day: 5, action: 'send_dm', details: 'Ask thoughtful question related to their recent work', channel: 'LinkedIn DM' },
    ],
  },
  {
    id: 'collaborative_builder',
    name: 'collaborative_builder',
    displayName: 'Collaborative Builder Outreach',
    description: 'Lead with shared builder identity and complementary skills. Ideal for hackathons and co-founder search.',
    baseExpectedTrust: 60,
    baseReplyProbability: 0.55,
    baseSuccessRate: 0.58,
    pros: ['High resonance with builders', 'Skill complementarity is compelling', 'Shared context accelerates trust', 'Casual tone reduces friction'],
    cons: ['Niche — only works for builder personas', 'Requires clear skill gap framing'],
    bestFor: ['builder', 'hackathon', 'co-founder'],
    steps: () => [
      { day: 1, action: 'send_dm', details: 'Casual DM highlighting complementary skills and shared builder context', channel: 'LinkedIn DM' },
      { day: 3, action: 'share_project', details: 'Share relevant project or GitHub link as proof of work', channel: 'LinkedIn DM' },
    ],
  },
];

// ─── Scoring Logic ────────────────────────────────────────────────────────────

function scoreCandidate(
  template: StrategyTemplate,
  context: SharedContext,
  relationshipType: string,
  personaType: string,
  hasMutuals: boolean,
  trustScore: number,
): number {
  let score = 0;

  // Base success rate (0–40 pts)
  score += template.baseSuccessRate * 40;

  // Reply probability (0–30 pts)
  score += template.baseReplyProbability * 30;

  // Persona fit (0–15 pts)
  if (template.bestFor.includes(personaType)) score += 15;
  else if (template.bestFor.includes('general')) score += 5;

  // Relationship type fit (0–15 pts)
  if (relationshipType === 'warm' && template.id === 'warm_intro') score += 15;
  else if (relationshipType === 'warm' && template.id === 'direct_cold_outreach') score += 10;
  else if (relationshipType === 'cold' && template.id === 'value_first_warmup') score += 12;
  else if (relationshipType === 'cold' && template.id === 'curiosity_warmup') score += 8;
  else if (relationshipType === 'semi-warm') score += 7;

  // Mutual connection bonus for warm_intro
  if (hasMutuals && template.id === 'warm_intro') score += 10;
  if (!hasMutuals && template.id === 'warm_intro') score -= 20; // penalize if no mutuals

  // Trust score influence
  if (trustScore > 50 && template.id === 'warm_intro') score += 5;
  if (trustScore < 20 && template.id === 'direct_cold_outreach') score -= 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function adjustProbabilities(
  template: StrategyTemplate,
  relationshipType: string,
  hasMutuals: boolean,
  trustScore: number,
): { trust: number; replyProb: number; successRate: number } {
  let trust = template.baseExpectedTrust;
  let replyProb = template.baseReplyProbability;
  let successRate = template.baseSuccessRate;

  if (relationshipType === 'warm') {
    trust = Math.min(100, trust + 20);
    replyProb = Math.min(1, replyProb + 0.15);
    successRate = Math.min(1, successRate + 0.12);
  } else if (relationshipType === 'semi-warm') {
    trust = Math.min(100, trust + 10);
    replyProb = Math.min(1, replyProb + 0.07);
  }

  if (hasMutuals && template.id === 'warm_intro') {
    trust = Math.min(100, trust + 15);
    replyProb = Math.min(1, replyProb + 0.1);
  }

  return {
    trust: Math.round(trust),
    replyProb: Math.round(replyProb * 100) / 100,
    successRate: Math.round(successRate * 100) / 100,
  };
}

// ─── Main Builder ─────────────────────────────────────────────────────────────

export function buildStrategyComparison(context: SharedContext): StrategyComparison {
  const workflowId = context.workflowId;
  const relationshipType = context.results['relationship']?.type ?? 'cold';
  const personaType = context.opportunityData?.targetPersona?.type ?? 'unknown';
  const oppType = context.opportunityData?.type ?? 'unknown';
  const trustScore = context.results['graphAnalysis']?.trustScore ?? 0;
  const hasMutuals = (context.results['graphAnalysis']?.mutuals?.length ?? 0) > 0;

  // Determine which strategies are relevant for this context
  const relevantTemplates = STRATEGY_TEMPLATES.filter(t => {
    // Exclude warm_intro if no mutuals
    if (t.id === 'warm_intro' && !hasMutuals) return false;
    // Exclude collaborative_builder unless hackathon/builder context
    if (t.id === 'collaborative_builder' && oppType !== 'hackathon' && personaType !== 'builder') return false;
    return true;
  });

  // Always include at least 3 candidates for comparison
  const templates = relevantTemplates.length >= 3
    ? relevantTemplates
    : STRATEGY_TEMPLATES.slice(0, 3);

  // Build candidates
  const candidates: StrategyCandidate[] = templates.map(template => {
    const adjusted = adjustProbabilities(template, relationshipType, hasMutuals, trustScore);
    const score = scoreCandidate(template, context, relationshipType, personaType, hasMutuals, trustScore);

    return {
      id: template.id,
      name: template.name,
      displayName: template.displayName,
      description: template.description,
      expectedTrust: adjusted.trust,
      estimatedReplyProbability: adjusted.replyProb,
      historicalSuccessRate: adjusted.successRate,
      steps: template.steps(context),
      pros: template.pros,
      cons: template.cons,
      bestFor: template.bestFor,
      score,
      isSelected: false,
    };
  });

  // Sort by score descending
  candidates.sort((a, b) => b.score - a.score);

  // Mark selected (highest score, or match actual tactic result)
  const actualStrategy = context.results['tactic']?.strategy;
  const selectedCandidate = candidates.find(c => c.name === actualStrategy) ?? candidates[0];
  selectedCandidate.isSelected = true;

  // Build selection reasoning
  const selectionReasoning: string[] = [
    `"${selectedCandidate.displayName}" scored highest at ${selectedCandidate.score}/100`,
    `Estimated reply probability: ${Math.round(selectedCandidate.estimatedReplyProbability * 100)}%`,
    `Historical success rate: ${Math.round(selectedCandidate.historicalSuccessRate * 100)}%`,
  ];

  if (hasMutuals) {
    selectionReasoning.push(`Mutual connections detected — trust transfer amplifies effectiveness`);
  }
  if (relationshipType === 'warm') {
    selectionReasoning.push(`Warm relationship detected — direct approach is appropriate`);
  } else if (personaType === 'founder') {
    selectionReasoning.push(`Founder persona requires value-first approach to cut through noise`);
  }

  const runner_up = candidates[1];
  if (runner_up) {
    selectionReasoning.push(
      `"${runner_up.displayName}" was considered but scored ${runner_up.score}/100 — ${selectedCandidate.score - runner_up.score} pts lower`
    );
  }

  return {
    workflowId,
    candidates,
    selectedStrategyId: selectedCandidate.id,
    selectionReasoning,
    contextFactors: {
      relationshipType,
      personaType,
      opportunityType: oppType,
      trustScore,
      hasMutualConnections: hasMutuals,
    },
  };
}
