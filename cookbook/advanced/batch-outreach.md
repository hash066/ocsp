# 🚀 Batch Outreach

> Run strategies across 50+ targets simultaneously with intelligent rate limiting and deduplication.

---

## When to Use Batch Mode

- You have a list of 20+ target companies and want to find the best entry point for each
- You're running a job search across multiple companies in the same sector
- You want to compare strategy recommendations across targets before executing any

## The Workflow

```mermaid
graph TD
    A[Target List: 50 companies] --> B[Batch Recon]
    B --> C[Rank by graph density]
    C --> D[Top 10: Auto-select strategy]
    C --> E[Middle 20: Queue for review]
    C --> F[Bottom 20: Park for later]
    D --> G[Generate drafts in parallel]
    G --> H[Human approval queue]
    H --> I[Staggered dispatch]
```

## Rate Limiting

| Channel | Max per hour | Max per day | Cool-off |
|---|---|---|---|
| LinkedIn DM | 10 | 50 | 2 min between sends |
| Email | 20 | 100 | 30 sec between sends |
| WhatsApp | 5 | 20 | 5 min between sends |
| LinkedIn Connection | 15 | 80 | 1 min between sends |

## Deduplication

The batch engine prevents embarrassing double-sends:
- Checks if a target was contacted in the last 30 days
- Checks if a draft already exists for the same target + opportunity
- Checks if the target appears in multiple batch runs

## Example Prompt

```
Run batch recon on all fintech companies in my opportunity pipeline.
Rank by connection density. Generate strategies for the top 10 only.
Don't send anything yet — I want to review first.
```

## Agent Output

```
[Agent] Batch recon initiated for 47 opportunities
[Agent] Processing... ████████████████████ 47/47

═══ BATCH RESULTS ═══

Tier 1 (High density, auto-strategy):
  1. Onfinance    — 5 connections — Indirect Alumni Trail
  2. Razorpay     — 3 connections — Direct Builder Pitch
  3. PayPal       — 2 connections — Event Catalyst

Tier 2 (Medium density, needs review):
  4-23. [20 companies with 1 connection each]

Tier 3 (Cold targets, parked):
  24-47. [24 companies with 0 connections]

[Agent] Generating drafts for Tier 1 (3 targets)...
[Agent] Tier 2 queued for manual strategy selection.
[Agent] Tier 3 parked. Recommend: build connections first.
```
