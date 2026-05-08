# Skill: YouGet Outreach Generation

## Overview
This skill defines the operational logic for the OpenClaw Opportunity Platform's `message-gen` subagent. It dictates how the AI interprets target context and generates highly specific, human-sounding outreach.

## Triggers
- Event: `job.plan.created`
- Intent match: `User requests direct message draft for a specific target`

## Execution Logic

1. **Context Ingestion:**
   - Consume target profile links (LinkedIn, GitHub).
   - Retrieve user's "Proof of Work" from the local Memory vector store.
   - Analyze target's recent posts/activity.

2. **Strategy Selection:**
   - **Direct/Hustler:** For startup founders (short, punchy, value-first).
   - **Technical/Builder:** For engineering leads (focus on specific tech stack, architecture, or recent repos).
   - **Indirect/Collaborative:** For peers (focus on shared problems, e.g., scaling bottlenecks).

3. **Drafting Constraints (Strict):**
   - **NO BUZZWORDS:** Absolutely no use of "delve", "tapestry", "leverage", "unlock".
   - **NO EMOJIS:** Maintain a professional, peer-to-peer tone.
   - **FORMATTING:** No em-dashes (`—`). Use standard hyphens or commas.

## Output
Emits event `job.draft.ready` containing:
- `strategy_used`: (string)
- `draft_text`: (string)
- `confidence_score`: (float)
