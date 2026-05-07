/**
 * Polished end-to-end demo scenarios for OpenClaw intelligence visualization.
 *
 * Demo 1: Hackathon Teammate Discovery
 *   - skill gap detection, graph analysis, teammate recommendation, collaborative outreach
 *
 * Demo 2: Founder Outreach
 *   - retrieval-augmented strategy selection, warmup sequencing, trust-aware outreach
 *
 * Demo 3: Referral Discovery
 *   - alumni graph reasoning, intro path scoring, sequencing optimization
 */

import { DemoScenario } from '../models/visualization';

// ─── Demo 1: Hackathon Teammate Discovery ────────────────────────────────────

export const hackathonDemoPayload = {
  opportunityId: 'opp_hackathon_001',
  opportunityType: 'hackathon',
  opportunity: {
    id: 'opp_hackathon_001',
    type: 'hackathon',
    name: 'HackPES 2026 — AI Track',
    requiredSkills: ['React', 'FastAPI', 'Computer Vision'],
    targetPersona: { type: 'builder', name: 'Jamie' },
  },
  user: {
    id: 'user_123',
    name: 'Alex',
    role: 'Frontend Engineer',
    skills: ['React', 'FastAPI', 'Tailwind', 'TypeScript'],
    college: 'PES University',
    hackathonActivity: true,
  },
  graph: {
    network: [
      {
        name: 'Jamie',
        skills: ['Computer Vision', 'YOLO', 'PyTorch', 'OpenCV'],
        hackathonActivity: true,
        college: 'PES University',
        mutualProjects: ['OpenSource CV Toolkit'],
      },
      {
        name: 'Priya',
        skills: ['ML Ops', 'Docker', 'FastAPI'],
        hackathonActivity: false,
        college: 'PES University',
      },
    ],
    mutualConnections: [{ name: 'Jamie' }],
    sharedCommunities: ['PES Hackathon Club', 'AI Builders Discord'],
  },
};

export const hackathonDemoScenario: DemoScenario = {
  id: 'demo_hackathon_001',
  name: 'Hackathon Teammate Discovery',
  description:
    'Alex needs a Computer Vision specialist for HackPES 2026. OpenClaw analyzes the skill gap, traverses the connection graph, and generates a collaborative outreach sequence targeting Jamie.',
  tags: ['hackathon', 'teammate', 'skill-gap', 'graph-analysis'],
  payload: hackathonDemoPayload,
  expectedOutcome: {
    strategy: 'collaborative_builder',
    sequenceLength: 2,
    highlights: [
      'Detected missing skill: Computer Vision',
      'Found Jamie in graph with 100% skill match',
      'Shared college + hackathon activity → trust boost',
      'Collaborative builder tone selected for builder persona',
    ],
  },
};

// ─── Demo 2: Founder Outreach ────────────────────────────────────────────────

export const founderDemoPayload = {
  opportunityId: 'opp_founder_002',
  opportunityType: 'founder_outreach',
  opportunity: {
    id: 'opp_founder_002',
    type: 'hiring',
    name: 'AI Engineer role at Stealth Startup',
    targetPersona: {
      type: 'founder',
      name: 'Sarah Chen',
      company: 'Stealth AI',
      stage: 'pre-seed',
      recentActivity: ['Published AI agent architecture post', 'Spoke at YC Demo Day'],
    },
  },
  user: {
    id: 'user_456',
    name: 'Sam',
    role: 'AI Builder',
    skills: ['AI', 'LLMs', 'Python', 'LangChain', 'RAG'],
    portfolio: ['github.com/sam/rag-engine', 'Built production LLM pipeline at 10k users'],
  },
  graph: {
    network: [],
    mutualConnections: [],
    sharedCommunities: [],
  },
};

export const founderDemoScenario: DemoScenario = {
  id: 'demo_founder_002',
  name: 'Founder Outreach',
  description:
    'Sam wants to reach Sarah, a pre-seed AI founder. No mutual connections exist. OpenClaw retrieves similar successful founder outreach patterns from pgvector and selects a value-first warmup sequence.',
  tags: ['founder', 'cold-outreach', 'retrieval-augmented', 'value-first'],
  payload: founderDemoPayload,
  expectedOutcome: {
    strategy: 'value_first_warmup',
    sequenceLength: 4,
    highlights: [
      'Cold relationship detected — direct outreach penalized',
      'Founder persona → value-first warmup selected',
      'pgvector retrieved 2 similar founder outreach patterns (85% success rate)',
      '4-touch sequence: like → comment → DM → follow-up',
    ],
  },
};

// ─── Demo 3: Referral Discovery ──────────────────────────────────────────────

export const referralDemoPayload = {
  opportunityId: 'opp_referral_003',
  opportunityType: 'referral_request',
  opportunity: {
    id: 'opp_referral_003',
    type: 'job',
    name: 'Software Engineer — Google Bangalore',
    targetPersona: {
      type: 'recruiter',
      name: 'David Nair',
      company: 'Google',
      college: 'PES University',
    },
  },
  user: {
    id: 'user_789',
    name: 'Jordan',
    role: 'Software Engineer',
    college: 'PES University',
    skills: ['Go', 'Distributed Systems', 'Kubernetes'],
  },
  graph: {
    network: [
      {
        name: 'Priya',
        company: 'Google',
        college: 'PES University',
        role: 'Senior SWE',
        mutualProjects: [],
      },
    ],
    mutualConnections: [{ name: 'Priya' }],
    sharedCommunities: ['PES Alumni Network'],
    alumniPaths: [
      {
        from: 'Jordan',
        via: 'Priya',
        to: 'David Nair',
        trustScore: 72,
        introLikelihood: 0.78,
      },
    ],
  },
};

export const referralDemoScenario: DemoScenario = {
  id: 'demo_referral_003',
  name: 'Referral Discovery',
  description:
    'Jordan wants a referral to Google. OpenClaw discovers an alumni path via Priya, scores the intro likelihood, and generates an optimized referral request sequence.',
  tags: ['referral', 'alumni-graph', 'intro-path', 'warm-outreach'],
  payload: referralDemoPayload,
  expectedOutcome: {
    strategy: 'warm_intro',
    sequenceLength: 3,
    highlights: [
      'Alumni graph path discovered: Jordan → Priya → David',
      'Shared college (PES University) → trust score +25',
      'Mutual connection Priya → trust score +20',
      'Warm intro sequence selected — 78% intro likelihood',
    ],
  },
};

// ─── Scenario Registry ───────────────────────────────────────────────────────

export const DEMO_SCENARIOS: Record<string, DemoScenario> = {
  hackathon: hackathonDemoScenario,
  founder:   founderDemoScenario,
  referral:  referralDemoScenario,
};

export const ALL_DEMO_PAYLOADS = {
  hackathon: hackathonDemoPayload,
  founder:   founderDemoPayload,
  referral:  referralDemoPayload,
};
