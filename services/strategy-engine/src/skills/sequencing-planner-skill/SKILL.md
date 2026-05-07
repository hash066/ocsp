# Sequencing Planner Skill

## Description
This OpenClaw skill generates a multi-step networking interaction sequence to optimize trust-building and maximize response probability while avoiding spam behavior.

## Inputs
- `relationshipType`: Warm, semi-warm, or cold.
- `targetPersona`: Persona classification (e.g., founder, recruiter, builder).

## Outputs
- `strategyType`: The overarching flow (e.g., 'direct_outreach', 'value_first_warmup').
- `steps`: Array of actionable steps with timing details.

## Sequencing Rules
- **Warm Relationship**: Direct outreach immediately. Follow up on Day 3.
- **Cold + Founder Persona**: Warm up with likes (Day 1) and insightful comments (Day 2). DM on Day 4 with concise proof.
- **Cold + Standard**: Profile view (Day 1), customized connection request (Day 2), thoughtful DM (Day 5).
