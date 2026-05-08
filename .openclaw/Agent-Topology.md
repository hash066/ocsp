# OpenClaw Agent Topology

This document outlines the distributed swarm architecture of the OpenClaw system. Rather than relying on a monolithic LLM call, OpenClaw operates as a mesh of highly specialized, independent subagents that pass state autonomously.

## Agent Roles

### 1. The Scraper Agent (Opportunity Service)
- **Role:** The sensory input of OpenClaw.
- **Capabilities:** Equipped with web search and extraction tools. It autonomously sweeps the web for high-signal targets based on the user's normalized intent.
- **Self-Healing:** If primary extraction via Firecrawl is rate-limited or blocked by anti-bot measures, the Scraper Agent autonomously spins up a fallback headless Playwright instance.

### 2. The Strategist Agent (Strategy Engine)
- **Role:** The tactical planner.
- **Capabilities:** Receives matched opportunities and determines the exact approach. By analyzing the target's recent posts and the user's constraints, it selects a specific outreach tactic (e.g., "Direct/Hustler", "Technical/Builder", "Indirect/Collaborative").

### 3. The Scribe Agent (Message-Gen)
- **Role:** The strict executor.
- **Capabilities:** Takes the plan from the Strategist and retrieves the user's "Proof of Work" from Long-Term Memory. It is heavily constrained by deterministic tone guidelines to ensure the final output is indistinguishable from a highly competent human.

---

## Topology Flow

```mermaid
graph TD
    User((User)) -->|Intent via UI| OA[Onboarding Agent]
    OA -->|Emit: intent.created| IN[Intent Normalizer]
    
    IN -->|Emit: intent.normalized| SA[Scraper Agent]
    SA -.->|Tool Call| Exa[Exa Search API]
    SA -.->|Tool Call| FC[Firecrawl Extractor]
    
    SA -->|Emit: opportunity.matched| ST[Strategist Agent]
    ST -->|Emit: plan.created| MSG[Scribe Agent]
    
    MSG -.->|Retrieves Proof of Work| Mem[(Long-Term Memory)]
    MSG -->|Emit: draft.ready| HITL{Human-in-the-Loop}
    
    HITL -->|Approve| Dispatch[Messaging Service]
```
