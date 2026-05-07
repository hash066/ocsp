# Strategic Relationship Intelligence Engine - Architecture & Design

This document outlines the system architecture, internal workflow, data models, and API definitions for the Strategic Relationship Intelligence Engine, which acts as the core strategy layer orchestrated by OpenClaw.

## 1. System Architecture

The Engine is best designed as a modular monolith or a standalone microservice within the OpenClaw ecosystem, likely built with **FastAPI (Python)** due to its performance, async capabilities, and native compatibility with AI and data processing libraries.

```mermaid
graph TD
    subgraph "External Services (OpenClaw Orchestrated)"
        OS[Opportunity Service]
        US[User Profile Service]
        GS[Graph Service]
        IA[Intent Analysis]
        TS[Tracking Service]
    end

    subgraph "API / Ingestion Layer"
        API[FastAPI Router]
        Validator[Data Validator / Pydantic]
    end

    subgraph "Core Intelligence Modules"
        RCE[Relationship Classification Engine]
        SGE[Skill Gap Engine]
        PE[Persona Analysis Engine]
        OCE[Opportunity Context Engine]
        IDE[Intent Detection Engine]
    end

    subgraph "Decision & Execution Layer"
        SSE[Strategy Selection Engine]
        SQE[Sequencing Engine]
        APG[Action Plan Generator]
    end

    subgraph "Data Storage"
        VectorDB[(Vector DB / pgvector)]
        GraphDB[(Graph DB / Neo4j - Optional)]
        RelationalDB[(PostgreSQL)]
    end

    OS --> API
    US --> API
    GS --> API
    IA --> API
    TS --> API

    API --> Validator
    Validator --> RCE
    Validator --> SGE
    Validator --> PE
    Validator --> OCE
    Validator --> IDE

    RCE --> SSE
    SGE --> SSE
    PE --> SSE
    OCE --> SSE
    IDE --> SSE

    VectorDB <--> SSE
    RelationalDB <--> SSE

    SSE --> SQE
    SQE --> APG
    APG --> OpenClaw[Return to OpenClaw]
```

## 2. Data Flow & Orchestration Flow

OpenClaw coordinates the gathering of required data and then triggers the Strategy Engine.

1. **Trigger:** A user action (e.g., "Find me a teammate for ETHIndia") initiates an OpenClaw workflow.
2. **Data Gathering:** OpenClaw fetches data from the Opportunity, User, Graph, and Intent services.
3. **Engine Invocation:** OpenClaw calls the Strategy Engine via `POST /api/v1/strategy/generate`.
4. **Context Aggregation (Internal):** The Engine validates the massive payload using Pydantic models.
5. **Parallel Analysis (Internal):**
   - *Relationship Engine* scores the trust level.
   - *Intent Engine* maps the "Find teammate" goal to a collaborative intent.
   - *Persona Engine* profiles the target candidates.
   - *Opportunity Engine* determines the "Hackathon" context (fast, casual).
6. **Strategy Selection (Internal):** The outputs merge into the `Strategy Selection Engine`. It queries the `Strategy Database` for historical success templates matching these parameters.
7. **Plan Generation (Internal):** The `Sequencing Engine` and `Action Plan Generator` structure the final timeline and output.
8. **Response:** The Engine returns the structured plan to OpenClaw.
9. **Execution (External):** OpenClaw routes the plan to the Outreach Generation Service.
10. **Feedback Loop:** The Tracking Service monitors replies. On success/failure, OpenClaw calls `POST /api/v1/strategy/feedback` to update the Strategy DB.

## 3. Core Engine Logic & Scoring Systems

### Relationship Scoring System
Relationships are scored dynamically to evaluate trust and warmth.

```python
def calculate_relationship_score(user_graph, target_graph):
    score = 0
    signals = []

    if user_graph.college == target_graph.college:
        score += 25
        signals.append("same_college")
    if user_graph.city == target_graph.city:
        score += 5
        signals.append("same_city")
    if has_mutual_connections(user_graph, target_graph):
        score += 20
        signals.append("mutual_connection")
    if set(user_graph.hackathons) & set(target_graph.hackathons):
        score += 15
        signals.append("same_hackathon")
    # ... more signals

    classification = "cold"
    if score >= 60:
        classification = "warm"
    elif score >= 30:
        classification = "semi-warm"
        
    return score, classification, signals
```

### Strategy Formula
The Strategy Selection Engine uses a multi-dimensional matching algorithm. If a historical strategy exists with high confidence, it uses it. Otherwise, it synthesizes one based on intent and persona.

```python
Strategy = match_historical_strategy(
    relationship_class=classification,
    intent=user_intent,
    opportunity_type=opportunity.type,
    target_persona=target.persona
)
```

## 4. API Definitions (FastAPI)

```python
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

class StrategyRequest(BaseModel):
    user_context: UserProfileData
    target_context: TargetProfileData
    opportunity_data: OpportunityData
    graph_data: GraphData
    intent_data: IntentData

@router.post("/api/v1/strategy/generate")
async def generate_strategy(payload: StrategyRequest):
    """
    Main entry point for OpenClaw.
    Analyzes the aggregated data and returns a structured outreach strategy.
    """
    # 1. Run core modules (can be async/parallel)
    relationship_context = await analyze_relationship(payload.user_context, payload.target_context, payload.graph_data)
    persona = await detect_persona(payload.target_context)
    intent = await detect_intent(payload.intent_data)
    opp_context = await analyze_opportunity(payload.opportunity_data)
    
    # 2. Select Strategy
    strategy = await select_strategy(relationship_context, persona, intent, opp_context)
    
    # 3. Generate Sequences
    plan = await generate_sequence(strategy)
    
    return plan

@router.post("/api/v1/strategy/feedback")
async def record_feedback(feedback: StrategyFeedbackData):
    """
    Endpoint for OpenClaw to report back success/failure metrics from the Tracking Service,
    enabling the continuous learning loop.
    """
    await update_strategy_weights(feedback)
    return {"status": "success"}
```

## 5. Database Schema (PostgreSQL)

To support the `Strategy Database` and Feedback Learning Loop, a relational database is essential.

**Table: `strategies`**
Stores the generalized strategy templates.
- `id` (UUID)
- `name` (String) e.g., "warm_alumni_v3"
- `base_tone` (String)
- `base_channel` (String)
- `created_at` (Timestamp)

**Table: `strategy_conditions`**
Maps what conditions trigger a strategy.
- `id` (UUID)
- `strategy_id` (UUID)
- `relationship_type` (String) e.g., "warm"
- `target_persona` (String)
- `opportunity_type` (String)
- `intent` (String)

**Table: `strategy_performance`**
Tracks the success rates to feed the learning loop.
- `id` (UUID)
- `strategy_id` (UUID)
- `total_uses` (Int)
- `successful_replies` (Int)
- `reply_rate` (Float)
- `last_updated` (Timestamp)

## 6. Implementation Roadmap

### Phase 1: Core Intelligence (Weeks 1-2)
- Build the data schemas (Pydantic models) representing the input from OpenClaw.
- Implement the `Relationship Classification Engine` (heuristic/weight-based scoring).
- Implement the `Persona Analysis Engine` and `Opportunity Context Engine` using structured LLM outputs (e.g., via OpenAI structured outputs) to map unstructured text into concrete persona/context categories.

### Phase 2: The Decision Layer (Weeks 3-4)
- Set up the PostgreSQL Strategy Database.
- Pre-populate the database with 20-30 baseline strategies (e.g., `founder_cold_outreach`, `hackathon_warm_peer`).
- Build the `Strategy Selection Engine` to query and rank the best strategy based on inputs.
- Build the `Action Plan Generator` to convert strategies into structured JSON sequence plans.

### Phase 3: OpenClaw Orchestration & Learning (Weeks 5-6)
- Wrap the modules in FastAPI endpoints.
- Integrate with OpenClaw.
- Implement the `/feedback` endpoint.
- Develop the script that adjusts strategy confidence scores based on reply rates over time (Feedback Learning Loop).

## 7. Explainability & Trust Rules
Every JSON output returned to OpenClaw MUST include a `reasoning` block.
Example:
```json
"reasoning": {
    "why_this_strategy": "Target is a founder (prefers brevity), relationship is cold (requires credibility-first).",
    "why_this_channel": "Founders respond better on Twitter/X than LinkedIn according to historical DB.",
    "confidence_score": 0.85
}
```
This ensures the system remains an explainable "strategist" rather than a black-box text generator.
