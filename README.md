<p align="center">
  <h1 align="center">OpenClaw</h1>
  <p align="center">
    <strong>Your AI Chief of Staff for Strategic Professional Networking</strong>
  </p>
  <p align="center">
    An autonomous, microservice-based orchestration platform that correlates your identity graph with high-value targets to execute hyper-personalized, multi-channel outreach — so you never send a cold message again.
  </p>
  <p align="center">
    <a href="https://youtu.be/yPZ2umDN0rY">🎬 Watch Demo</a> · <a href="./cookbook/">📖 Strategic Cookbook</a> · <a href="./docs/architecture.md">🏗️ Architecture</a> · <a href="./services/message-gen/COLD%20OUTREACH%20MEGA-GUIDE.md">📝 Outreach Guide</a>
  </p>
</p>

---

## 🎯 The Problem

Cold outreach is broken.

Every day, thousands of engineers, founders, and builders send the same LinkedIn DM: *"Hi, I came across your profile and I'd love to connect."* These messages get ignored because they offer zero context, zero value, and zero personalization.

**OpenClaw fixes this.** It ingests your entire professional identity — LinkedIn connections, GitHub repositories, event history, resume — and builds a queryable **Identity Graph**. When you want to reach someone, OpenClaw doesn't just draft a message. It:

1. **Scans your graph** for shared connections, alumni overlap, and mutual events
2. **Classifies the target's personality** (Hustler, Visionary, Operator, Relational, Technical)
3. **Selects the optimal strategy** (Direct Pitch, Indirect Alumni Trail, 30-Day Nurture, Multi-Channel Blitz)
4. **Generates human-sounding drafts** that pass the "would a real person say this?" test
5. **Dispatches across channels** (LinkedIn DM, Email, WhatsApp) with staggered timing

The result: outreach that feels like it came from a thoughtful peer who did their homework at 2 AM, not a language model summarizing a LinkedIn profile.

---

## 🎬 Demo

<p align="center">
  <a href="https://youtu.be/yPZ2umDN0rY">
    <img src="https://img.youtube.com/vi/yPZ2umDN0rY/maxresdefault.jpg" alt="OpenClaw Demo Video" width="700"/>
  </a>
</p>

> **[▶ Watch the full demo on YouTube](https://youtu.be/yPZ2umDN0rY)** — See OpenClaw identify an alumni cluster at a target company, select the Indirect Trail strategy, draft a peer outreach message, intercept the async response, and pivot to a warm CTO introduction — all in real time.

---

## 🦞 OpenClaw Integration

YouGet runs as a **skill suite for OpenClaw**. The OpenClaw gateway acts as the control plane and user-facing interface (via Telegram, Discord, CLI, or any supported channel). YouGet's microservices are the HTTP tool backends that OpenClaw invokes.

```
User (Telegram / CLI / Discord)
  → OpenClaw Gateway (port 3000)
    → Matches intent to YouGet skill
      → HTTP call to local microservice (ports 3010-3080)
        → Response flows back through OpenClaw to user
```

### Skills Provided

| Skill | Trigger | Endpoint | Purpose |
|---|---|---|---|
| `youget-recon` | "look up / scan / research" | `GET :3020/connections/people` | Identity graph recon |
| `youget-strategy` | "reach out / contact / pitch" | `POST :3030/api/v1/strategy/plan` | Strategy selection |
| `youget-draft` | "draft / write / compose" | `POST :3011/v1/drafts/generate` | Anti-AI message generation |
| `youget-dispatch` | "send / dispatch / ship" | `POST :3050/dispatch/send` | Multi-channel delivery |
| `youget-opportunities` | "find / show opportunities" | `GET :3010/api/v1/opportunities` | Lead discovery |

### Memory Architecture

| Layer | Technology | Scope |
|---|---|---|
| **OpenClaw Memory** | OpenClaw native (session + long-term) | User preferences, conversation history, proactive scheduling |
| **YouGet Short-Term** | Redis + BullMQ queue payloads | Active strategy trace, in-flight drafts, current target context |
| **YouGet Long-Term** | PostgreSQL + pgvector | User identity graph, connection database, outreach history, semantic embeddings |

> Full skill definitions: [`.openclaw/skills/`](./.openclaw/skills/) | Proactive behavior: [`.openclaw/HEARTBEAT.md`](./.openclaw/HEARTBEAT.md)

---

## 🏗️ Architecture

YouGet is a fully decoupled **pnpm monorepo** with 10 specialized microservices, connected by BullMQ job queues over Redis, with PostgreSQL (pgvector) as the persistent data layer. The OpenClaw gateway on port 3000 acts as the orchestration layer.

```mermaid
graph TB
    subgraph OpenClaw["OpenClaw Runtime (Port 3000)"]
        GW["Gateway + Skills Router"]
        TG["Telegram"] & DC["Discord"] & CLI["CLI Chat"]
    end

    subgraph Client
        UI["YouGet Dashboard<br/>(Port 3060)"]
    end

    subgraph Ingestion
        OB["Onboarding Service"]
        LP["LinkedIn ZIP Parser"]
        GH["GitHub Enricher"]
        RE["Resume Extractor"]
    end

    subgraph Orchestration
        IW["Intent Worker"]
        OP["Opportunity Service<br/>(Port 3010)"]
        SE["Strategy Engine<br/>(Port 3030)"]
    end

    subgraph Generation
        MG["Message Gen<br/>(Port 3011)"]
        MD["Message Dispatch<br/>(Port 3050)"]
    end

    subgraph Data
        PG[("PostgreSQL<br/>+ pgvector")]
        RD[("Redis<br/>+ BullMQ")]
        CS["Connections Service<br/>(Port 3020)"]
    end

    TG & DC & CLI --> GW
    GW -->|youget-recon| CS
    GW -->|youget-strategy| SE
    GW -->|youget-draft| MG
    GW -->|youget-dispatch| MD
    GW -->|youget-opportunities| OP
    UI --> OB
    OB --> LP & GH & RE
    OB -->|intent.created| RD
    RD -->|queue| IW --> OP
    OP --> SE
    SE -->|plan.created| RD
    RD -->|queue| MG
    MG -->|draft.ready| RD
    RD -->|queue| MD
    MD -->|dispatch| LI["LinkedIn"] & GM["Gmail"] & WA["WhatsApp"]
    LP -->|connections.import| RD --> CS
    CS & OP & SE & MG --> PG
```

### Service Map

| Service | Port | Responsibility |
|---|---|---|
| **OpenClaw Gateway** | **3000** | Control plane, skill routing, channel integration (Telegram/Discord/CLI) |
| **Onboarding** | 3060 | User intake, LinkedIn ZIP parsing, resume extraction, GitHub enrichment |
| **Opportunity** | 3010 | Lead discovery, opportunity scraping, strategy trigger |
| **Connections** | 3020 | LinkedIn graph storage, alumni cluster queries |
| **Strategy Engine** | 3030 | Target personality classification, strategy selection, plan generation |
| **Message Gen** | 3011 | Draft generation with anti-AI rules, multi-variant output |
| **Message Dispatch** | 3050 | Multi-channel delivery (LinkedIn, Gmail, WhatsApp), attempt tracking |
| **Intent Worker** | — | Processes raw user intent, chains to opportunity pipeline |
| **Notification** | — | Real-time event notifications to dashboard |
| **Strategy DB** | — | Persistent strategy plan storage and retrieval |
| **Dashboard** | 3080 | API gateway, proxy layer for frontend |

### Shared Packages

| Package | Purpose |
|---|---|
| `@oscp/db` | Prisma ORM schema, migrations, client, seed scripts |
| `@oscp/queue` | BullMQ queue names, payload schemas (Zod-validated) |
| `@oscp/types` | Shared TypeScript interfaces across services |
| `@oscp/utils` | Environment config, logging, common utilities |

---

## 🧠 What Makes OpenClaw Different

### 1. Identity Graph, Not Just a Contact List
OpenClaw doesn't store a flat list of names. It builds a **directed graph** of professional relationships, annotated with:
- Institutional overlap (same college, same company alumni)
- Event co-attendance (conferences, hackathons, meetups)
- 2nd-degree connection mapping
- Role-based clustering (engineers at Company X, PMs at Company Y)

This graph is the foundation for every strategy decision.

### 2. Deterministic Strategy Engine
Instead of asking an LLM "write me a cold message," OpenClaw runs a **deterministic strategy selection pipeline**:

```
Graph Signal → Personality Classification → Strategy Type → Message Style → Channel Selection
```

| Graph Signal | Strategy Selected |
|---|---|
| 3+ connections at target company | Indirect Alumni Trail |
| 1 connection + shared event | Event Catalyst |
| 0 connections, target has open-source repos | Open-Source Trojan Horse |
| 0 connections, no context | Pain-Point Solver (value-first) |

### 3. Anti-AI Message Generation
OpenClaw's message-gen service enforces a strict **[Anti-AI Manifesto](./cookbook/fundamentals/anti-ai-manifesto.md)**:
- ❌ No em-dashes (the #1 AI tell)
- ❌ No buzzwords ("delve," "tapestry," "leverage," "unlock")
- ❌ No "Hope this finds you well"
- ✅ Mandatory contractions ("I'm" not "I am")
- ✅ Specific references over generic flattery
- ✅ Channel-specific length limits (LinkedIn DM: 90 words, Email: 125 words)

### 4. Async Human-in-the-Loop
OpenClaw doesn't send messages without your approval. The Agent Console presents:
1. The reasoning trace (why this strategy was selected)
2. The draft variants (2-3 options with confidence scores)
3. An approve/reject interface

After dispatch, it monitors for inbound responses and **pivots the strategy in real time** (e.g., peer confirms they introduced you to the CTO → agent immediately generates the follow-up draft).

---

## 📖 Strategic Cookbook

The **[Strategic Cookbook](./cookbook/)** contains 28 files across 6 categories — the complete playbook for using OpenClaw effectively.

| Category | Highlights |
|---|---|
| **[Fundamentals](./cookbook/fundamentals/)** | Identity Graph pipeline, Personality Engine (5 archetypes), Anti-AI Manifesto, full architecture diagrams |
| **[Recipes](./cookbook/recipes/)** | 10 strategies including Open-Source Trojan Horse 🔥, 30-Day Nurture, Multi-Channel Blitz, VC Reverse Scout |
| **[Advanced](./cookbook/advanced/)** | Custom strategy types, webhook integrations (Slack/Notion), batch outreach, LLM voice tuning |
| **[Case Studies](./cookbook/case-studies/)** | PayPal VP outreach, Onfinance alumni trail (Kunal → CTO), YC hackhouse entry |
| **[Templates](./cookbook/templates/)** | 30+ copy-paste templates for LinkedIn DM, cold email, WhatsApp, and multi-touch sequences |

---

## 💻 Setup & Run

### Prerequisites
- **Node.js** v22+ (required by OpenClaw)
- **pnpm** (`npm install -g pnpm`)
- **Docker Desktop** (for PostgreSQL + Redis)
- **OpenClaw CLI** (`npm install -g openclaw@latest`)

### 1. Start Infrastructure
```powershell
docker-compose up -d
```

### 2. Install Dependencies
```powershell
pnpm install
```

### 3. Environment Configuration
```powershell
cp .env.example .env
# Edit .env with your API keys (Anthropic, OpenAI, Gmail OAuth, etc.)
```

### 4. Database Setup
```powershell
pnpm db:generate
pnpm db:migrate
pnpm db:seed        # Optional: seed with sample data
```

### 5. Run YouGet Services
```powershell
pnpm run dev:stack-ui
```
This starts all 10 microservices concurrently (ports 3010-3080).

### 6. Start the OpenClaw Gateway
In a **separate terminal**:
```powershell
openclaw gateway --port 3000
```

### 7. Verify
```powershell
openclaw status          # Should show healthy
openclaw skills list     # Should show youget-* skills
openclaw chat            # Start interacting
```

### Quick Demo Script
```powershell
# Or use the all-in-one launcher:
powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/start-demo.ps1
```

---

## 📁 Repository Structure

```
.
├── cookbook/                 # 📖 Strategic Cookbook (28 files)
├── docs/                    # Architecture docs, API contracts, queue events
├── packages/
│   ├── db/                  # Prisma schema, migrations, seed
│   ├── queue/               # BullMQ queue definitions + Zod schemas
│   ├── types/               # Shared TypeScript interfaces
│   └── utils/               # Environment config, logging
├── services/
│   ├── onboarding/          # User intake + LinkedIn/GitHub ingestion
│   ├── opportunity/         # Lead discovery + scraping
│   ├── connections/         # LinkedIn graph storage + queries
│   ├── strategy-engine/     # Personality classification + strategy selection
│   ├── message-gen/         # Draft generation + Anti-AI enforcement
│   ├── message-dispatch/    # Multi-channel delivery + tracking
│   ├── intent/              # Raw intent processing worker
│   ├── notification/        # Real-time event notifications
│   ├── strategy-db/         # Strategy plan persistence
│   └── dashboard/           # API gateway + proxy
├── scripts/                 # Automation scripts (e2e, infra setup)
├── docker-compose.yml       # PostgreSQL (pgvector) + Redis
└── package.json             # Monorepo root with concurrently scripts
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla JS + CSS (zero-framework, premium dark UI) |
| **API Layer** | Fastify (TypeScript) |
| **Orchestration** | BullMQ + Redis |
| **Database** | PostgreSQL 16 + pgvector (via Prisma ORM) |
| **Validation** | Zod (runtime schema enforcement) |
| **Build** | pnpm workspaces + TypeScript |
| **Infrastructure** | Docker Compose |
| **Browser Automation** | Puppeteer/Playwright (LinkedIn, WhatsApp scripts) |

---

## 🏆 Hackathon Context

OpenClaw was built for the **OpenClaw Hackathon** to demonstrate that cold outreach can be transformed from spam into strategy. The platform addresses a high-value problem: every engineer, founder, and builder needs to network, but most do it badly because they lack the tools to be genuinely personal at scale.

### Evaluation Criteria Mapping

| Criteria | Weight | How OpenClaw Addresses It |
|---|---|---|
| **Working Prototype** | 35% | 10 microservices, async job queues, real LinkedIn/GitHub ingestion, interactive dashboard |
| **Technical Depth** | 25% | Custom strategy engine (not an LLM wrapper), Zod-validated queue contracts, pgvector for semantic search |
| **UI/UX & Novelty** | 15% | Premium dark-mode dashboard, agent console with reasoning traces, human-in-the-loop approval flow |
| **Relevance & Impact** | 15% | Directly solves the cold outreach problem for high-stakes professional networking |
| **Documentation** | 10% | 28-file Strategic Cookbook, architecture docs, Anti-AI Manifesto, this README |

---

## 📄 License & Disclosure

- See [`OpenClaw_AI_Disclosure.docx`](./OpenClaw_AI_Disclosure%20(2).docx) for AI tool usage disclosure.
