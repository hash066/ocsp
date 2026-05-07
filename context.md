# OCSP (OpenClaw Service Platform) Context

## Project Overview
This repository contains the OCSP platform, built as a **pnpm workspaces monorepo** (compatible with Turborepo). It follows an event-driven microservices architecture where independent services communicate asynchronously via a shared message queue (BullMQ/Redis).

The core philosophy is strict separation of concerns, strong type sharing across boundaries, and a single source of truth for database schemas.

## Tech Stack
- **Runtime:** Node.js 20 + TypeScript
- **Framework:** Fastify (Preferred) or Express
- **Database:** PostgreSQL (with `pgvector` for embeddings)
- **ORM:** Prisma
- **Message Queue:** BullMQ + Redis
- **Scraping / Search:** Firecrawl + Playwright / Exa API
- **Frontend:** Next.js or React (in `apps/web`)

## Figma Design Boards
- **Main Architecture:** [Figma Board](https://www.figma.com/board/ws4g2wTfyDfBYI9vpm3heS/main-flow?t=HVnsP7geKLqoPw1J-1)
- **Onboarding Service:** [Figma Board](https://www.figma.com/board/euz41IvSqYltGq297v3QVl/onboarding-service?t=HVnsP7geKLqoPw1J-1)
- **Connections Service:** [Figma Board](https://www.figma.com/board/euz41IvSqYltGq297v3QVl/onboarding-service?t=HVnsP7geKLqoPw1J-1)

## Architecture Details

### Shared Packages (`packages/`)
These are shared libraries owned by the entire team. PRs require universal review.
- **`db`**: Single source of truth for Prisma schema and migrations. Exports the Prisma client singleton.
- **`types`**: Shared TypeScript interfaces/types auto-generated or manually synced across services.
- **`queue`**: BullMQ definitions and job payload contracts.
- **`utils`**: Core utilities (Logging, Errors, Auth/JWT helpers).

### Microservices (`services/`)
Each service runs independently with its own environment and Dockerfile. 

| Service | Owner | Responsibilities |
|---------|-------|------------------|
| **`onboarding`** | N | Handles initial user intake forms, saves user data, and kicks off intent creation. |
| **`intent`** | I | Normalizes intents using LLMs, handles vector embeddings, and generates user intent summaries. |
| **`connections`** | I | Scrapes and imports connection data (e.g., LinkedIn) and builds user connection graphs. |
| **`opportunity`** | I | Manages scraping pipelines (Exa, Firecrawl), schema extraction, and matches opportunities to intents. |
| **`notification`** | I | Manages preferences and dispatches notifications via channels (Push, Email, Telegram, Discord). |
| **`strategy-db`** | H & I | Collects knowledge/content (YouTube, X, LinkedIn) and extracts tactics/strategies into a shared database. |
| **`strategy-engine`** | A | Analyzes skills vs. opportunities, infers paths, and selects optimal tactics/channels. |
| **`message-gen`** | H | Generates contextual message drafts, applies tone variants, and checks for quality/anti-spam. |
| **`message-dispatch`**| N | Dispatches approved drafts to final destinations (Email, LinkedIn, X, Discord) and tracks reply statuses. |

## Workflow & Communication Map
The system uses BullMQ for robust, asynchronous progression.

1. **Onboarding**: `POST /onboard` -> Emits `intent.created`
2. **Intent**: Consumes `intent.created` -> Normalizes -> Emits `intent.normalized`
3. **Opportunity**: Consumes `intent.normalized` -> Matches -> Emits `opportunity.matched`
4. **Strategy Engine**: Consumes `opportunity.matched` -> Plans tactic -> Emits `plan.created`
5. **Message Gen**: Consumes `plan.created` -> Generates variants -> (User Approves) -> Emits `draft.approved`
6. **Message Dispatch**: Consumes `draft.approved` -> Sends -> Emits `tracking.update`
7. **Intent**: Consumes `tracking.update` to complete the feedback loop.

## Collaboration Rules
1. **Never edit another member's service folder.**
2. Schema changes in `packages/db` require PR + full team review (**[DB CHANGE]** tag).
3. Queue payload contracts (`packages/queue`) are immutable once agreed upon.
4. Branches follow `<member>/<service>/<short-desc>`.
