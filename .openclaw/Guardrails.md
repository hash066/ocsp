# OpenClaw Guardrails & Alignment

The primary danger of autonomous LLM agents is hallucination and the "AI Tone" (spammy, generic text). OpenClaw mitigates this using a strict, deterministic alignment framework.

## 1. The "Anti-AI" Prompting Engine
OpenClaw’s Scribe Agent is mathematically constrained against using generic vocabulary. 

We utilize a strict operational guide: [COLD OUTREACH MEGA-GUIDE.md](../services/message-gen/COLD OUTREACH MEGA-GUIDE.md).

**Enforcement:**
- The orchestrator runs under `oscpStrict()` checks.
- If the required alignment files are missing, the generator refuses to initialize, failing fast rather than generating unaligned text.
- Prompt injection of "Proof of Work" forces the model to ground its claims in the user's actual `pgvector` memory store.

## 2. Human-in-the-Loop (HITL) 
While OpenClaw is capable of end-to-end autonomous execution, the **Stakes are Too High** for automated, blind outreach. 
- OpenClaw pauses execution at the `draft.ready` state.
- It requires cryptographically signed approval from the user via the UI before releasing the payload to the Messaging Dispatch service.

## 3. Autonomous Self-Reflection
Before a draft reaches the HITL gateway, OpenClaw utilizes a `QualityService` to critique its own output. If the generated text contains flagged buzzwords (e.g., "delve", "leverage"), OpenClaw rejects its own draft and recursively regenerates it until it passes the alignment threshold.
