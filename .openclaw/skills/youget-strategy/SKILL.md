---
name: youget-strategy
description: >
  Select the optimal outreach strategy for a target person or company. Classifies
  the target's personality (Hustler, Visionary, Operator, Relational, Technical),
  selects the best strategy type (Direct, Indirect, Nurture, Event Catalyst),
  and generates a strategy plan with channel selection and message style.
  Use this after running youget-recon when the user wants to reach out to someone.
version: 1.0.0
---

# YouGet Strategy — Outreach Strategy Selection

## When to Use
- User says "reach out to", "contact", "message", "connect with", "pitch", "network with"
- After `youget-recon` has been run and the user wants to proceed

## Workflow

### Step 1: Trigger Strategy Engine
Send the target data to the Strategy Engine:

```
POST http://localhost:3030/api/v1/strategy/plan
Content-Type: application/json

{
  "opportunity": {
    "id": "{opportunityId}",
    "type": "{job|cohort|cofounder|networking}",
    "targetName": "{target person name}",
    "targetCompany": "{company}",
    "targetRole": "{their role}",
    "targetLinkedIn": "{linkedin url if available}"
  },
  "userId": "{user id from onboarding}"
}
```

### Step 2: Parse the Response
The engine returns:
- `workflowId` — Unique trace ID for this strategy run
- `results` — Strategy selection with confidence scores
- `traces` — Full reasoning timeline
- `plan` — Execution plan with steps

### Step 3: Present Strategy Card
Format the result for the user:

```
═══ STRATEGY CARD ═══
Strategy: {strategy type}
Hook Style: {cracked_competence | hyper_specific | value_first | relationship_build}
Channel: {linkedin_dm | email | whatsapp}
Confidence: {score}
Reasoning: {brief explanation}
═══════════════════════
```

### Step 4: Ask for Approval
Always ask the user: "Want me to generate a draft message using this strategy?"
If yes, proceed with `youget-draft`.

## Rules
- NEVER skip strategy selection and go straight to drafting.
- Always present the strategy card before generating any messages.
- If confidence is below 0.5, warn the user and suggest alternative approaches.
