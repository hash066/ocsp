# 🏗️ YouGet Service Architecture

This document provides a complete technical overview of how YouGet orchestrates strategic outreach across its microservice stack.

---

## System Overview

```mermaid
graph TB
    subgraph User Layer
        UI[YouGet Dashboard<br/>Port 3060]
        CLI[Console Input]
    end

    subgraph Onboarding Service
        OB[Onboarding API<br/>Fastify + Multipart]
        LP[LinkedIn ZIP Parser]
        RP[Resume Extractor]
        GH[GitHub Asset Enricher]
    end

    subgraph Queue Layer
        R[(Redis + BullMQ)]
        Q1[intent.created]
        Q2[connections.import]
        Q3[plan.created]
        Q4[draft.ready]
    end

    subgraph Workers
        IW[Intent Worker]
        OW[Opportunity Worker]
        CW[Connections Worker]
        DW[Dispatch Worker]
    end

    subgraph Core Services
        OP[Opportunity Service<br/>Port 3010]
        SE[Strategy Engine<br/>Port 3030]
        MG[Message Gen<br/>Port 3011]
        MD[Message Dispatch<br/>Port 3050]
        CS[Connections Service<br/>Port 3020]
    end

    subgraph Data Layer
        DB[(PostgreSQL<br/>Prisma ORM)]
    end

    subgraph External
        LI[LinkedIn]
        GM[Gmail API]
        WA[WhatsApp Web]
        GHE[GitHub API]
    end

    UI --> OB
    CLI --> OB
    OB --> LP --> Q2
    OB --> RP
    OB --> GH
    OB --> Q1
    Q1 --> IW --> OP
    OP --> OW --> SE
    Q2 --> CW --> CS
    SE --> Q3 --> MG
    MG --> Q4 --> DW --> MD
    MD --> LI & GM & WA
    CS --> DB
    OP --> DB
    SE --> DB
    MG --> DB
    OB --> DB
```

---

## Service Breakdown

### 1. Onboarding (`services/onboarding/` — Port 3060)
The entry point. Accepts user profile data via multipart form:
- Parses LinkedIn export ZIPs → extracts `Connections.csv`
- Extracts resume text from PDF/TXT uploads
- Enriches GitHub profile (public repos, languages, stars)
- Creates `UserProfile` in Prisma and enqueues `intent.created`

### 2. Intent Worker (`services/intent/`)
Processes the user's raw intent text. Tags the intent with structured metadata and chains to the Opportunity service for lead discovery.

### 3. Opportunity Service (`services/opportunity/` — Port 3010)
Discovers and manages leads:
- Scrapes job boards, company pages, and social feeds
- Stores opportunities with structured metadata
- Exposes `/opportunities/:id/run-strategy` to trigger the Strategy Engine

### 4. Connections Service (`services/connections/` — Port 3020)
Manages the user's professional graph:
- Imports LinkedIn connections from CSV
- Stores nodes with `name`, `headline`, `linkedInUrl`, `company`
- Enables graph queries: "Find all RVCE alumni at Onfinance"

### 5. Strategy Engine (`services/strategy-engine/` — Port 3030)
The brain. Selects the optimal outreach strategy:
- Classifies target personality (Hustler/Visionary/Operator/Relational/Technical)
- Selects strategy type (Direct/Indirect/Trail/Nurture)
- Generates a `StrategyPlan` with channel, style, and sequence metadata
- Enqueues `plan.created` for message generation

### 6. Message Gen (`services/message-gen/` — Port 3011)
Generates the actual outreach drafts:
- Ingests `StrategyPlan` + `UserProfile` + `Opportunity` context
- Applies the [Anti-AI Manifesto](./anti-ai-manifesto.md) rules
- Outputs 2-3 variants with confidence scores
- Enforces channel-specific length limits

### 7. Message Dispatch (`services/message-dispatch/` — Port 3050)
Handles delivery after user approval:
- Gmail OAuth integration for email dispatch
- LinkedIn automation via browser scripting
- WhatsApp Web integration
- Tracks delivery attempts and response status

---

## Data Flow: Intent to Dispatch

```mermaid
sequenceDiagram
    participant U as User
    participant OB as Onboarding
    participant DB as PostgreSQL
    participant IW as Intent Worker
    participant OP as Opportunity
    participant SE as Strategy Engine
    participant MG as Message Gen
    participant MD as Dispatch

    U->>OB: Submit profile + intent
    OB->>DB: Create UserProfile
    OB->>IW: Enqueue intent.created
    IW->>OP: Chain opportunity scrape
    OP->>DB: Store opportunities
    U->>OP: Click "Run Strategy"
    OP->>SE: Trigger strategy selection
    SE->>DB: Read user graph + target profile
    SE->>SE: Classify personality + select strategy
    SE->>MG: Enqueue plan.created
    MG->>MG: Generate drafts (Anti-AI rules)
    MG->>DB: Store draft variants
    U->>MG: Approve draft
    MG->>MD: Enqueue draft.ready
    MD->>MD: Dispatch via LinkedIn/Email/WhatsApp
    MD->>DB: Log attempt + status
```

---

## Queue Architecture

| Queue Name | Producer | Consumer | Payload |
|---|---|---|---|
| `intent.created` | Onboarding | Intent Worker | `{ intentId, userId, rawText }` |
| `connections.import` | Onboarding | Connections Worker | `{ userId, people[] }` |
| `plan.created` | Strategy Engine | Message Gen | `{ planId, userId, strategy, target }` |
| `draft.ready` | Message Gen | Dispatch Worker | `{ draftId, userId, channel, content }` |

All queues use **BullMQ** backed by **Redis**. Workers implement exponential backoff with dead-letter queues for failed jobs.
