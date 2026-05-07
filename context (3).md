# Openclaw Opportunity Platform — `context.md`

This file is the **product + architecture context** for an “off‑portal opportunity intelligence + referral + outreach copilot” (LinkedIn first, X second) built with **Openclaw as the orchestration layer**.

It intentionally avoids designs that require **non-consensual access** to private network graphs or personal contact details.

---

## 1) Problem statement

High-signal opportunities (cohorts, hackhouses, founder-led hiring, competitions) are often distributed through **posts** and **community pages**, not job boards. Users miss them, apply late, and struggle with:

- finding opportunities matching their interests
- acting inside short “attention windows”
- finding credible referrals / warm intros
- assembling strong teammates
- managing follow-ups and learning what works

---

## 2) Goals / non-goals

### Goals

- **Discover** public-web opportunities and normalize them into structured objects.
- **Match** opportunities to user interests and constraints.
- **Map referrals** using **user-consented** network data + public signals.
- **Assist outreach** with ethical personalization, sequencing, and follow-ups.
- **Analytics + experiments**: learn best timing/approach based on outcomes.

### Non-goals (v1)

- Automated scraping of **private** LinkedIn/X content, 2nd-degree graphs, or contact databases behind ToS gates.
- “Manipulation” / deception. We optimize for **mutual fit** and **qualified replies**, with anti-spam guardrails.

---

## 3) Requirements summary

### Functional requirements (FR)

#### FR-1 Public-web opportunity discovery

- Ingest from: public webpages, public community pages, newsletters/RSS, event pages, cohort pages.
- Produce normalized `Opportunity` objects with:
  - `source_url`, `discovered_at`, `publisher` (site/org/account), `provenance` (field-level sources)
  - field-level and overall `confidence`
- De-duplicate across re-posts and mirrors.

#### FR-2 User profile + intent model

- User maintains: roles wanted, domains, geo/remote constraints, risk tolerance, time budget, portfolio links.
- “Asset vault”: proof artifacts (projects, demos, writing, GitHub).

#### FR-3 Matching + ranking

- Rank opportunities by relevance, urgency (deadline/freshness), and effort/ROI.
- Explain “why matched” and “missing gaps”.

#### FR-4 Network graph (consent-based) + referral paths

- Build a `Person` graph from **user-imported** sources (exports/CSVs/contacts).
- Provide intro paths: `User → Friend → Target` with scripts for the intro ask.
- Keep evidence/provenance for relationships.

#### FR-5 Team formation (teammate finder)

- Identify skill gaps for an opportunity.
- Suggest candidates from the user’s network who match gaps + have reachable intro paths.
- Generate partnership pitch + role split + timeline proposal.

#### FR-6 Outreach copilot + sequencing

- Generate channel-specific drafts (email/LinkedIn message/X DM) and follow-up schedules.
- Manual approval before sending (v1).
- Store every outreach attempt and outcome.

#### FR-7 Attention window detection

- For monitored sources/accounts/pages: alert on new relevant opportunities.
- Estimate best time-to-act and propose a small action plan:
  - public reply (value-add) vs DM vs warm intro (if available)

#### FR-8 Analytics + experimentation

- Track funnel: discovered → saved → applied/contacted → qualified reply → interview → outcome.
- Run **one experiment at a time** (e.g., “comment-first vs DM-first”), with guardrails (negative responses).

### Non-functional requirements (NFR)

- **NFR-Security**: encryption at rest, TLS in transit, secrets management, least privilege.
- **NFR-Privacy/Consent**: store PII only from user import or clearly public sources; delete/export data.
- **NFR-Compliance**: connectors must be ToS-aware; use official APIs or user-provided exports where required.
- **NFR-Reliability**: ingestion retries, idempotency, DLQ for failed jobs, observable pipelines.
- **NFR-Explainability**: provenance for extracted fields; confidence + “why” for matches and referrals.
- **NFR-Anti-spam**: rate limits, cooldown per target, stop conditions, and safe messaging constraints.

---

## 4) System architecture (high-level)

Openclaw is used as the **orchestrator** that calls the right tool per step (search/crawl/extract/dedupe/score).

```mermaid
graph TD
  UI["Web UI / Extension (later)"] --> API["API Gateway (REST)"]
  API --> Auth["Auth + Policy (consent, rate limits)"]
  API --> Core["Core Services"]
  API --> Queue["Job Queue"]

  Core --> Match["Matching + Ranking"]
  Core --> Graph["Network Graph + Referral Paths"]
  Core --> Outreach["Outreach Planner + Experiments"]

  Queue --> Ingest["Ingestion Workers"]
  Ingest --> Openclaw["Openclaw Orchestrator"]
  Openclaw --> Search["Web Search (Exa)"]
  Openclaw --> Crawl["Crawler (Firecrawl / fallback Playwright)"]
  Openclaw --> Extract["LLM Extractor + Rules"]
  Openclaw --> Dedupe["Entity Resolution + Dedup"]

  Core --> DB[("Postgres (primary)\n+ pgvector")]
  Ingest --> Blob["Object store (raw pages, artifacts)"]
  Core --> Notif["Notifications (email/telegram/discord)"]

  subgraph Observability
    Logs["Logs"] --> Dash["Dashboards/Alerts"]
    Metrics["Metrics"] --> Dash
    Traces["Traces"] --> Dash
  end
  API --> Logs
  Ingest --> Metrics
  Openclaw --> Traces
```

### Why this shape

- Keeps ingestion brittle parts (crawl/extract) out of the request path.
- Ensures every extracted field has provenance and can be re-validated.
- Allows gradual expansion of sources without rewriting the core product logic.

---

## 5) Data model (conceptual)

### Primary entities

- `User`
- `UserProfile` (intent, constraints, assets)
- `Opportunity`
- `Organization`
- `Person`
- `RelationshipEdge` (consent-based)
- `OpportunitySourceSnapshot` (raw content + parse version)
- `OutreachAttempt`
- `Experiment` + `ExperimentAssignment`

### Opportunity (normalized) — minimum fields

- `id`
- `title`
- `type` (cohort | hackhouse | competition | founder_hiring | grant | other)
- `org_id` (nullable)
- `source_url`
- `discovered_at`
- `deadline_at` (nullable)
- `location` (nullable)
- `requirements_text` (nullable)
- `cta` (apply_url / email / dm / form / comment_to_apply)
- `provenance_json` (field → source snippet/url)
- `confidence_json` (field → score)
- `fingerprint` (dedup key)

---

## 6) Key decisions (ADRs)

### ADR-001: Use Openclaw as orchestrator, not crawler

**Status:** Accepted

**Context:** We need flexible pipelines that can mix search, crawling, extraction, dedup, and scoring across many sources.

**Decision:** Use Openclaw to coordinate tool calls and apply consistent schemas, provenance, retries, and safety guardrails. Use specialized crawlers (Firecrawl / Playwright) for retrieval.

**Alternatives considered:**
- “Only Playwright/Scrapy”: more engineering + more breakage across random sites.
- “Only Firecrawl”: insufficient control for edge cases.

**Consequences:**
- Positive: fast iteration; consistent structured outputs; easy tool swapping.
- Negative: requires orchestration discipline and strict schema validation.

---

### ADR-002: Consent-based graph (imports) for referrals

**Status:** Accepted

**Context:** Users want 1st/2nd degree referrals “like Oracle/LinkedIn,” but direct extraction of private graphs is ToS/ethical risk.

**Decision:** Build the referral graph from **user imports/exports** and public affiliations. Provide “ask-for-intro” paths with evidence.

**Alternatives considered:**
- Automated scraping of private platform graphs (rejected).

**Consequences:**
- Positive: shippable, defensible, privacy-respecting.
- Negative: some users have less coverage until they import more data.

---

### ADR-003: Postgres + pgvector as primary store

**Status:** Accepted

**Context:** We need relational integrity (users, opportunities, outreach) + semantic retrieval for matching and dedup.

**Decision:** Use Postgres for primary data and pgvector for embeddings.

**Alternatives considered:**
- MongoDB (flexible, but harder joins + integrity)
- Separate vector DB (extra ops overhead)

**Consequences:**
- Positive: simpler ops, strong consistency, great querying.
- Negative: embedding workloads need tuning and indexing discipline.

---

## 7) API (initial surface) + parameter conventions

All endpoints are JSON REST. Use the deterministic parameter categorization (5 tiers):

1) **Required** (can’t execute without)  
2) **Filtering** (what is returned)  
3) **Range** (bounds/thresholds)  
4) **Output control** (pagination/fields/sort)  
5) **Standard** (auth/request-id, etc.)

### Auth (standard)

- **Standard params**:
  - `Authorization: Bearer <token>`
  - `X-Request-Id` (optional)

### Opportunities

#### `POST /v1/opportunities/ingest`

- **Required**: `source_url` OR `raw_text` (one of)
- **Filtering**: none
- **Range**: none
- **Output control**: `dry_run` (boolean)
- **Standard**: auth headers

Returns an ingestion job id.

#### `GET /v1/opportunities`

- **Required**: none
- **Filtering**: `type`, `tags[]`, `org`, `status`, `source`, `matched=true|false`
- **Range**: `deadline_before`, `deadline_after`, `posted_after`
- **Output control**: `limit`, `cursor`, `sort=rank|deadline|freshness`
- **Standard**: auth headers

#### `GET /v1/opportunities/:id`

- Returns the normalized opportunity, provenance, confidence, and extraction snapshot refs.

### Matching

#### `POST /v1/match/run`

- **Required**: `user_id` (or infer from auth)
- **Filtering**: `opportunity_ids[]` (optional)
- **Range**: none
- **Output control**: `top_k`

### Network graph

#### `POST /v1/network/import`

- **Required**: `source` (e.g., `linkedin_export`, `contacts_csv`) + `file_id`
- **Output control**: `dry_run`

#### `GET /v1/network/referrals`

- **Filtering**: `opportunity_id` OR `org_id` OR `target_person_id`
- **Output control**: `limit`

### Outreach

#### `POST /v1/outreach/draft`

- **Required**: `opportunity_id`, `target_person_id` (or `channel + handle`)
- **Filtering**: `channel=email|linkedin|x|discord`
- **Output control**: `tone`, `length=short|medium|long`, `variant_id`

#### `POST /v1/outreach/send` (v2; v1 manual-only)

- **Required**: `draft_id`
- **Standard**: strict rate limits, consent checks, audit log

### Experiments

#### `POST /v1/experiments`

- **Required**: hypothesis, variants, primary_metric, guardrails

#### `GET /v1/analytics/outreach`

- **Filtering**: `channel`, `experiment_id`, `opportunity_type`
- **Range**: `from`, `to`
- **Output control**: `group_by=time_of_day|day_of_week|channel`

---

## 8) Failure modes + mitigations

- **Crawlers break / sites change**: keep snapshots; re-run extraction; fallback retrieval method; DLQ.
- **Low-quality contacts**: only public/consented sources; provenance + confidence; user verification flow.
- **Spammy optimization**: guardrail metrics + rate limits + manual send in v1.
- **Hallucinated extraction fields**: require provenance for every non-trivial field; “unknown” when missing.
- **Duplicate opportunities**: fingerprinting + vector similarity + canonical org ids.

---

## 9) Implementation phases (pragmatic)

### Phase 0 (1–2 weeks): ingestion + normalized `Opportunity`

- Exa/seed lists → crawl → extract → dedupe → store
- UI: searchable opportunity list + relevance explanation

### Phase 1: user profile + matching + alerts

- profile builder + “top opportunities” + deadline/freshness alerts

### Phase 2: consent-based network imports + referral paths

- import + entity resolution + intro scripts

### Phase 3: outreach drafts + experiments + analytics

- one experiment at a time; outcome tracking; best-time insights

