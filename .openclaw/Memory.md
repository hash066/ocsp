# OpenClaw Memory Implementation: YouGet

A core requirement for the hackathon is demonstrating a functional Memory implementation. YouGet handles short-term and long-term memory across the orchestration lifecycle using the following architecture, establishing true agentic context retention.

## 1. Short-Term Memory (Context Window)
- **Technology:** Redis & BullMQ Queue Payloads
- **Implementation:** During an active session, as the `strategy-engine` scrapes data and formulates plans, intermediate states are passed sequentially. When the user types an instruction in the Agent Console, the context of the *current* target is held in active memory (Redis). This allows the user to follow up with instructions like *"dm this founder"* without needing to restate the target's name or metadata. The short-term context is tightly coupled to the active `traceId`.

## 2. Long-Term Memory (RAG & Core Identity)
- **Technology:** PostgreSQL (`pgvector`) + Semantic Embeddings
- **Implementation:** 
  During the Onboarding flow, the user inputs their Intent and Profile links. This is parsed, vectorized, and saved permanently as the user's **Core Identity**. 
  
  When drafting messages, the `message-gen` service queries the database via the `asset-retrieval.service.ts` to "remember" the user's past projects. For example, if the system remembers the user built a "decentralized cache" previously, it automatically retrieves that specific **Proof of Work** embedding and injects it into the draft context when talking to a target interested in infrastructure scaling.

## 3. Subagent State Memory (Distributed Persistence)
- **Implementation:** Subagents (Connection Scraper, Message Generator) have persistent state tracking stored in relational tables. If an outreach message is sent, the system "remembers" the interaction, logs the delivery status, and updates the UI state (e.g., "Day 3 Follow up") so that the orchestration matrix does not accidentally re-engage the same target in the wrong state.
