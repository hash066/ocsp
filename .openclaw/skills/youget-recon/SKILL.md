---
name: youget-recon
description: >
  Run a full identity graph recon on a target person or company BEFORE sending
  any outreach. Scans the user's LinkedIn connections for alumni clusters,
  mutual connections, shared events, and role-based groupings. Returns a
  structured recon report with strategic angles ranked by confidence.
  Use this when the user asks about a person, a company, or wants to "look up"
  or "research" a networking target.
version: 1.0.0
---

# YouGet Recon — Identity Graph Intelligence

## When to Use
- User says "look up", "research", "scan", "recon", or "find connections at" a company or person
- ALWAYS run recon before any outreach strategy — this provides the data the strategy engine needs

## Workflow

### Step 1: Search Connections
Call the Connections service to find the user's LinkedIn connections at the target company:

```
GET http://localhost:3020/connections/people?company={companyName}
```

Response: Array of connection objects with `name`, `headline`, `linkedInUrl`, `company`.

### Step 2: Analyze Graph Density
- **3+ connections** → High density. Recommend: Indirect Alumni Trail strategy.
- **1-2 connections** → Medium density. Recommend: Direct + Mention strategy.
- **0 connections** → Cold target. Recommend: Pain-Point Solver or Value-First strategy.

### Step 3: Build Recon Report
Return a structured report to the user:

```
📊 Recon Report: {Company}
Connection Density: {count} connections found
Connections:
  - {Name} — {Headline}
  - {Name} — {Headline}
Strategic Angles Available:
  1. {Strategy type} — {confidence}
  2. {Strategy type} — {confidence}
```

## Rules
- NEVER send any outreach during recon. This is analysis only.
- Always report the connection count, even if zero.
- If the user wants to proceed after recon, suggest using the `youget-strategy` skill next.

## Output
Return the recon report as formatted text to the user.
