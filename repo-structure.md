# Monorepo Structure & Team Collaboration Plan

## Overview

This is a **pnpm/npm workspaces monorepo** (or you can use Turborepo). All services are independent, communicate via a shared message queue (BullMQ/Redis or similar), and share type definitions + DB schema packages to avoid drift.

## Figma Design Boards

- **Main Architecture:** [Figma Board](https://www.figma.com/board/ws4g2wTfyDfBYI9vpm3heS/main-flow?t=HVnsP7geKLqoPw1J-1)
- **Onboarding Service:** [Figma Board](https://www.figma.com/board/euz41IvSqYltGq297v3QVl/onboarding-service?t=HVnsP7geKLqoPw1J-1)
- **Connections Service:** [Figma Board](https://www.figma.com/board/euz41IvSqYltGq297v3QVl/onboarding-service?t=HVnsP7geKLqoPw1J-1)

**Team Assignments (from handwritten notes):**
| Member | Services |
|--------|----------|
| **N** | Onboarding Service, Message Dispatch & Tracking |
| **I** | Intent Service, Connections/Profile Service, Opportunity Scraping, Notification & Chat UI |
| **H** | Message Generation Service, Strategy DB (shared with I) |
| **A** | Strategy/Decision Engine |

---

## Full Folder Structure

```
oscp/
├── package.json                    ← workspace root (pnpm workspaces)
├── pnpm-workspace.yaml
├── turbo.json                      ← optional: Turborepo config
├── .env.example                    ← all env vars documented (no .env committed)
├── .gitignore
├── docker-compose.yml              ← local dev: postgres, redis, etc.
├── docker-compose.prod.yml
│
├── packages/                       ← SHARED PACKAGES (owned by no one, PR reviewed by all)
│   ├── db/                         ← Prisma schema + migrations (SINGLE SOURCE OF TRUTH)
│   │   ├── package.json
│   │   ├── prisma/
│   │   │   ├── schema.prisma       ← All models: User, Intent, Opportunity, OutreachAttempt, etc.
│   │   │   └── migrations/
│   │   ├── src/
│   │   │   ├── client.ts           ← export prisma client singleton
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   │
│   ├── types/                      ← Shared TypeScript interfaces (auto-generated from Prisma ideally)
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── intent.types.ts
│   │   │   ├── opportunity.types.ts
│   │   │   ├── user.types.ts
│   │   │   ├── strategy.types.ts
│   │   │   ├── message.types.ts
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   │
│   ├── queue/                      ← BullMQ queue definitions + job type contracts
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── queues.ts           ← queue names as constants
│   │   │   ├── jobs/
│   │   │   │   ├── intent.jobs.ts
│   │   │   │   ├── opportunity.jobs.ts
│   │   │   │   ├── strategy.jobs.ts
│   │   │   │   ├── message.jobs.ts
│   │   │   │   └── tracking.jobs.ts
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   │
│   └── utils/                      ← Logging, error handling, auth helpers
│       ├── package.json
│       ├── src/
│       │   ├── logger.ts
│       │   ├── errors.ts
│       │   ├── auth.ts             ← JWT verify helper
│       │   └── index.ts
│       └── tsconfig.json
│
├── services/
│   │
│   ├── onboarding/                 ★ OWNER: N
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts            ← Express/Fastify app entry
│   │   │   ├── routes/
│   │   │   │   ├── onboard.routes.ts     ← POST /onboard - intake form
│   │   │   │   └── profile.routes.ts     ← PATCH /profile - update signals
│   │   │   ├── handlers/
│   │   │   │   ├── onboard.handler.ts    ← save user, emit intent.created job
│   │   │   │   └── profile.handler.ts
│   │   │   ├── validators/
│   │   │   │   └── onboard.schema.ts     ← Zod schemas
│   │   │   └── jobs/
│   │   │       └── emit-intent.ts        ← pushes to intent queue after onboard
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── intent/                     ★ OWNER: I
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── workers/
│   │   │   │   ├── intent-normalize.worker.ts    ← consumes intent.created jobs
│   │   │   │   └── intent-update.worker.ts       ← consumes reply/edit feedback jobs
│   │   │   ├── services/
│   │   │   │   ├── normalize.service.ts          ← LLM call: extract tags, normalize text
│   │   │   │   ├── embedding.service.ts          ← pgvector embedding generation
│   │   │   │   └── artifact.service.ts           ← generate/update intent.md summary
│   │   │   └── routes/
│   │   │       └── intent.routes.ts              ← GET /intent/:userId, PATCH /intent
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── connections/                ★ OWNER: I
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── routes/
│   │   │   │   └── connections.routes.ts         ← GET /connections/:userId
│   │   │   ├── services/
│   │   │   │   ├── linkedin.service.ts           ← scrape/import LinkedIn connections
│   │   │   │   ├── graph.service.ts              ← build user connection graph
│   │   │   │   └── profile-info.service.ts       ← enrich connection profiles
│   │   │   └── workers/
│   │   │       └── sync-connections.worker.ts
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── opportunity/                ★ OWNER: I
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── pipelines/
│   │   │   │   ├── openclaw.pipeline.ts          ← seed lists + monitored pages
│   │   │   │   ├── exa-search.pipeline.ts        ← Exa API integration
│   │   │   │   └── firecrawl.pipeline.ts         ← Firecrawl/Playwright scraping
│   │   │   ├── services/
│   │   │   │   ├── schema-extraction.service.ts  ← extract structured data + confidence
│   │   │   │   ├── dedupe.service.ts             ← canonical org/person deduplication
│   │   │   │   └── snapshot.service.ts           ← raw snapshot store
│   │   │   ├── workers/
│   │   │   │   ├── scrape.worker.ts              ← scheduled scraping jobs
│   │   │   │   └── match.worker.ts               ← match opp to user intents
│   │   │   └── routes/
│   │   │       └── opportunity.routes.ts         ← GET /opportunities (filtered by intent)
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── notification/               ★ OWNER: I
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── router/
│   │   │   │   └── notification.router.ts        ← decides channel based on user prefs
│   │   │   ├── channels/
│   │   │   │   ├── pwa-push.channel.ts           ← Web Push API
│   │   │   │   ├── email.channel.ts              ← Resend/Sendgrid
│   │   │   │   ├── telegram.channel.ts           ← optional
│   │   │   │   ├── whatsapp.channel.ts           ← optional
│   │   │   │   └── discord.channel.ts            ← optional
│   │   │   ├── workers/
│   │   │   │   └── notify.worker.ts              ← consumes notification jobs
│   │   │   └── routes/
│   │   │       ├── chat.routes.ts                ← in-app chat/command box
│   │   │       └── preferences.routes.ts         ← user notification preferences
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── strategy-db/                ★ OWNER: H + I (shared)
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── collectors/
│   │   │   │   ├── youtube.collector.ts          ← YT transcript extraction via OpenClaw
│   │   │   │   ├── linkedin.collector.ts         ← LinkedIn posts/threads
│   │   │   │   └── x-twitter.collector.ts        ← X/Twitter posts
│   │   │   ├── extractors/
│   │   │   │   └── tactic.extractor.ts           ← situation→tactic→steps→examples
│   │   │   ├── services/
│   │   │   │   ├── dedupe.service.ts             ← deduplicate strategies
│   │   │   │   └── taxonomy.service.ts           ← tag taxonomy management
│   │   │   ├── workers/
│   │   │   │   └── ingest.worker.ts
│   │   │   └── routes/
│   │   │       └── strategy.routes.ts            ← GET /strategies (queried by engine)
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── strategy-engine/            ★ OWNER: A
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── services/
│   │   │   │   ├── skills.service.ts             ← infer user skills + constraints
│   │   │   │   ├── gap-analysis.service.ts       ← gap analysis vs opportunity
│   │   │   │   ├── path.service.ts               ← reachable paths via connection graph
│   │   │   │   └── tactic-picker.service.ts      ← pick tactic + channel + sequence
│   │   │   ├── workers/
│   │   │   │   └── plan.worker.ts                ← consumes opportunity.matched jobs
│   │   │   └── routes/
│   │   │       └── plan.routes.ts                ← GET /plan/:opportunityId/:userId
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   ├── message-gen/                ★ OWNER: H
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── services/
│   │   │   │   ├── asset-retrieval.service.ts    ← fetch user assets + opp snippets
│   │   │   │   ├── draft.service.ts              ← generate variants (human tone)
│   │   │   │   └── quality.service.ts            ← anti-spam + truthfulness + provenance
│   │   │   ├── workers/
│   │   │   │   └── generate.worker.ts            ← consumes plan.created jobs
│   │   │   └── routes/
│   │   │       └── draft.routes.ts               ← GET /drafts/:planId, POST /approve
│   │   ├── Dockerfile
│   │   └── tsconfig.json
│   │
│   └── message-dispatch/           ★ OWNER: N
│       ├── package.json
│       ├── src/
│       │   ├── index.ts
│       │   ├── channels/
│       │   │   ├── email.sender.ts               ← Email dispatch
│       │   │   ├── linkedin.sender.ts            ← manual-assist / official API
│       │   │   ├── x-dm.sender.ts                ← X DM via official API
│       │   │   └── discord-bot.sender.ts         ← Discord bot
│       │   ├── workers/
│       │   │   ├── dispatch.worker.ts            ← consumes approved_draft jobs
│       │   │   └── tracking.worker.ts            ← polls/webhooks for reply status
│       │   ├── services/
│       │   │   ├── tracking.service.ts           ← delivered/replied/ignored updates
│       │   │   └── feedback.service.ts           ← update best-time/best-strategy stats
│       │   └── routes/
│       │       └── outreach.routes.ts            ← GET /attempts, POST /reroute
│       ├── Dockerfile
│       └── tsconfig.json
│
├── apps/
│   └── web/                        ← Frontend (Next.js or React)
│       ├── package.json
│       ├── src/
│       │   ├── app/                ← Next.js app router pages
│       │   ├── components/
│       │   │   ├── onboarding/
│       │   │   ├── dashboard/
│       │   │   ├── opportunities/
│       │   │   ├── chat/           ← in-app chat/command box
│       │   │   └── drafts/
│       │   └── lib/
│       │       └── api.ts          ← typed API client
│       └── tsconfig.json
│
├── infra/
│   ├── nginx/
│   │   └── nginx.conf              ← reverse proxy routing to services
│   ├── k8s/                        ← optional Kubernetes configs
│   └── scripts/
│       ├── migrate.sh              ← run prisma migrate deploy
│       └── seed.sh
│
└── docs/
    ├── architecture.md             ← links to Figma boards
    ├── api-contracts.md            ← inter-service API contracts
    ├── queue-events.md             ← all job types + payload schemas
    └── onboarding.md               ← new dev setup guide
```

---

## Inter-Service Communication Map

```
onboarding ──→ [queue: intent.created] ──→ intent
                                              │
                                              ↓
                           [queue: intent.normalized] ──→ opportunity
                                                                │
                                                                ↓
                                           [queue: opportunity.matched] ──→ strategy-engine
                                                                                  │
                                                                                  ↓
                                                              [queue: plan.created] ──→ message-gen
                                                                                           │
                                                                                           ↓
                                                                   [queue: draft.approved] ──→ message-dispatch
                                                                                                      │
                                                                                    ┌─────────────────┘
                                                                                    ↓
                                                               [queue: tracking.update] ──→ intent (feedback loop)
```

---

## Queue Events (Shared Contract - packages/queue)

| Queue Name | Producer | Consumer | Payload |
|---|---|---|---|
| `intent.created` | onboarding | intent | `{ userId, rawText, profileSignals }` |
| `intent.normalized` | intent | opportunity | `{ userId, intentId, tags, embedding }` |
| `opportunity.matched` | opportunity | strategy-engine | `{ userId, opportunityId, matchScore }` |
| `plan.created` | strategy-engine | message-gen | `{ userId, planId, tacticId, targetPersona }` |
| `draft.ready` | message-gen | notification | `{ userId, draftId, variants[] }` |
| `draft.approved` | message-gen | message-dispatch | `{ draftId, channel, recipientId }` |
| `tracking.update` | message-dispatch | intent | `{ attemptId, status, replyContent }` |
| `notification.send` | any | notification | `{ userId, type, payload }` |

---

## Team Workflow Rules (No Merge Conflicts)

### Rule 1: Never edit another person's service folder
Each service is a clearly bounded ownership zone. If you need something from another service, ask for a queue event or add an endpoint — don't touch their files.

### Rule 2: Schema changes require a PR + team review
The `packages/db` schema is the one shared thing everyone depends on. Any migration PR must be tagged **[DB CHANGE]** and reviewed by all members before merge.

### Rule 3: Queue contracts are frozen once agreed
Once a job type is in `packages/queue`, its payload interface is immutable unless you open a discussion. Adding optional fields is OK; renaming or removing breaks other services.

### Rule 4: Branch naming convention
```
<member>/<service>/<short-desc>
e.g:
  n/onboarding/add-profile-step
  i/opportunity/exa-integration
  h/message-gen/anti-spam-checker
  a/strategy-engine/gap-analysis-v2
```

### Rule 5: Service-level feature flags
Each service has its own `.env` and its own `Dockerfile`. You can deploy and test your service independently without touching others.

### Rule 6: Local development
```bash
# Start shared infra only (postgres + redis)
docker-compose up postgres redis

# Start only your service
cd services/onboarding && pnpm dev

# Run all services (integration testing)
docker-compose up
```

---

## Getting Started (Day 1 Checklist)

```bash
# 1. Clone repo
git clone <repo-url> && cd <repo>

# 2. Install all dependencies from root
pnpm install

# 3. Copy and fill env
cp .env.example .env

# 4. Start infra
docker-compose up postgres redis -d

# 5. Run DB migrations
cd packages/db && pnpm prisma migrate dev

# 6. Start your service
cd services/<your-service> && pnpm dev
```

---

## Recommended Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js 20 + TypeScript | Shared types across all services |
| Framework | Fastify | Faster than Express, built-in schema validation |
| ORM | Prisma | Single schema file, type-safe queries |
| Queue | BullMQ + Redis | Reliable job queues, retries, monitoring UI |
| Vector DB | pgvector (Postgres extension) | No extra DB for embeddings |
| Scraping | Firecrawl + Playwright | As shown in architecture |
| Search | Exa API | As shown in architecture |
| Email | Resend | Simple API, good DX |
| Auth | Clerk or better-auth | Don't build auth from scratch |
| Monorepo | pnpm workspaces + Turborepo | Fast installs, parallel builds |
