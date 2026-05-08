# OpenClaw State Machine & Orchestration

The defining characteristic of OpenClaw is its event-driven nervous system. Unlike sequential scripts that crash when an API times out, OpenClaw is a distributed state machine powered by **BullMQ** and **Redis**.

## The Event Mesh

State is never lost; it is mutated and passed asynchronously.

### State Transitions
1. `intent.created` 
   - **Trigger:** Human inputs intent via UI.
   - **Consumer:** Intent Normalizer.
2. `intent.normalized`
   - **Trigger:** Intent converted to vector tags.
   - **Consumer:** Opportunity Pipeline.
3. `opportunity.matched`
   - **Trigger:** Scraping tools extract a high-signal target.
   - **Consumer:** Strategy Engine.
4. `plan.created`
   - **Trigger:** Tactic assigned to target.
   - **Consumer:** Message Generator.
5. `draft.ready`
   - **Trigger:** Payload drafted and self-reviewed.
   - **Consumer:** Pauses for HITL (Human-in-the-Loop).

## Idempotency and Fault Tolerance
Every OpenClaw worker is designed to be **idempotent**. If the Redis connection drops, or the machine restarts, the orchestrator automatically picks up the exact `traceId` and resumes processing without duplicating outreach.

By decoupling the subagents via BullMQ, we completely eliminate the "Infinite LLM Loop" problem common in standard agentic architectures (like AutoGPT). OpenClaw executes one deterministic step, logs the action, and sleeps until the next queue event triggers.
