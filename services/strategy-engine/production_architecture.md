# Production Architecture Migration: Strategic Relationship Intelligence

This document outlines the final production architecture for aligning the `strategy-engine` with the fully orchestrated OpenClaw stack, incorporating Exa, Firecrawl, Playwright, Postgres/pgvector, BullMQ, and Langfuse/OpenTelemetry tracing.

## 1. Updated Architecture Diagram

```mermaid
graph TD
    subgraph "External Retrieval Layer"
        Exa[Exa API - Discovery]
        Firecrawl[Firecrawl - Structured Extraction]
        Playwright[Playwright - JS/Fallback]
        Exa --> |Seed URLs| Firecrawl
        Firecrawl --> |Fallback| Playwright
    end

    subgraph "Async BullMQ Topology"
        DQ[discovery.jobs]
        EQ[extraction.jobs]
        OQ[orchestration.matched]
        PQ[plan.created]
    end

    subgraph "OpenClaw Orchestrator (Strategy Engine)"
        Primary[Primary Strategy Claw]
        Planner[Planner Claw]
        Dispatcher[Dispatcher Claw]
        Memory[Memory Claw]
        Guardrails[Guardrail Middleware]
        
        Primary --> Guardrails
        Guardrails --> Planner
        Planner --> Dispatcher
        
        subgraph "Subclaws"
            RC[relationship-claw]
            GC[graph-claw]
            TC[teammate-claw]
            SC[sequencing-claw]
        end
        
        Dispatcher --> RC
        Dispatcher --> GC
        Dispatcher --> TC
        Dispatcher --> SC
    end

    subgraph "Postgres + pgvector Layer"
        DB[(PostgreSQL)]
        Traces[(Trace & Provenance Logs)]
        Vectors[(pgvector: Profiles/Strategies)]
    end

    subgraph "Observability"
        Langfuse[Langfuse / OTel]
    end

    External Retrieval Layer --> |Ingest| DQ
    DQ --> EQ
    EQ --> OQ
    OQ --> Primary
    
    Primary <--> Memory
    Memory <--> DB
    Memory <--> Vectors
    
    Primary --> PQ
    Primary -.- |Trace Events| Langfuse
```

## 2. Updated Folder Structure

```text
services/strategy-engine/
├── src/
│   ├── index.ts
│   ├── claws/
│   │   ├── primary.claw.ts
│   │   ├── planner.claw.ts
│   │   ├── dispatcher.claw.ts
│   │   ├── memory.claw.ts
│   │   └── subclaws/
│   │       ├── relationship.claw.ts
│   │       ├── graph.claw.ts
│   │       ├── teammate.claw.ts
│   │       └── sequencing.claw.ts
│   ├── integrations/
│   │   ├── exa/               # External Discovery
│   │   ├── firecrawl/         # Structured Extraction
│   │   └── playwright/        # Fallback Scraper
│   ├── lib/
│   │   ├── queue.ts           # BullMQ Topology
│   │   └── telemetry.ts       # Langfuse/OTel Hooks
│   ├── models/
│   │   ├── context.ts         # SharedContext + Provenance
│   │   └── vector.ts          # pgvector schemas
│   ├── orchestration/
│   │   └── workflow.ts        # OpenClaw execution runtime
│   └── workers/
│       ├── discovery.worker.ts
│       ├── extraction.worker.ts
│       └── opportunity.worker.ts
```

## 3. Queue Topology (BullMQ)

To ensure the heavy I/O of web scraping does not block orchestration:
1. **`discovery.jobs`**: Uses Exa to find targeted URLs (e.g., founder profiles, hackathon pages).
2. **`extraction.jobs`**: Uses Firecrawl to pull structured JSON from the URLs.
3. **`orchestration.matched`**: Triggered once data is extracted and pushed to Postgres. Consumed by `opportunity.worker.ts` to trigger the OpenClaw orchestration.
4. **`plan.created`**: Emits the final networking strategy payload.

## 4. Tracing Architecture & Provenance Model

We are adopting Langfuse/OpenTelemetry to track the multi-agent execution tree. Every action inside the `SharedContext` tracks its provenance:

```json
{
  "traceId": "t-12345",
  "provenance": {
    "source": "https://linkedin.com/in/example",
    "timestamp": "2026-05-08T12:00:00Z",
    "confidence": 0.95,
    "originClaw": "firecrawl-extractor"
  }
}
```

This prevents AI hallucinations and ensures the `graph-claw` only trusts verified extraction endpoints.

## 5. pgvector Schema Plan

To support adaptive memory and similarity search for teammates/founders, we utilize `pgvector`:

**Table: `profile_embeddings`**
- `id` (UUID)
- `user_id` (UUID)
- `embedding` (vector 1536) -> Based on OpenAI `text-embedding-3-small` representation of skills/interests.
- `metadata` (JSONB)

**Table: `historical_strategies`**
- `id` (UUID)
- `tactic_name` (String)
- `embedding` (vector 1536) -> Represents the scenario it was used for (e.g., "warm intro to recruiter").
- `success_rate` (Float)

## 6. Extraction Pipeline & Dedupe

1. Exa finds a URL.
2. Firecrawl extracts JSON matching our `UserProfile` schema.
3. **Guardrail/Dedupe**: Before saving to Postgres, we query `pgvector` for semantic similarity to detect if this profile already exists under a different handle.
4. If Firecrawl fails, the worker gracefully fails over to the Playwright fallback script to extract the raw DOM.

## 7. Migration Roadmap

- **Phase 1 (Week 1)**: Inject Exa and Firecrawl stubs. Split the BullMQ workers into `discovery` and `extraction` queues.
- **Phase 2 (Week 2)**: Update the OpenClaw `SharedContext` to strictly enforce the `Provenance` interface. Add Langfuse instrumentation to `workflow.ts`.
- **Phase 3 (Week 3)**: Migrate the `MemoryClaw` to read/write directly to PostgreSQL and `pgvector` for retrieval-augmented drafting (e.g., finding the best strategy based on vector similarity rather than simple if/else logic).
- **Phase 4 (Week 4)**: Activate Playwright fallbacks and launch production end-to-end tests.
