---
name: youget-opportunities
description: >
  Discover and list networking opportunities from the YouGet opportunity
  pipeline. Searches for open roles, cohort applications, hackathon entries,
  and founder residency programs relevant to the user's intent and skills.
  Use this when the user asks about job openings, opportunities, or wants
  to explore what's available at a company or in a sector.
version: 1.0.0
---

# YouGet Opportunities — Lead Discovery

## When to Use
- User asks "what opportunities are there", "find roles at", "show me openings"
- User wants to explore networking targets before running recon or strategy

## Workflow

### Step 1: Fetch Opportunities
Query the Opportunity service:

```
GET http://localhost:3010/api/v1/opportunities?userId={userId}
```

Optional filters:
- `?company={name}` — Filter by company
- `?type={job|cohort|hackathon|residency}` — Filter by type
- `?take={number}` — Limit results

### Step 2: Present Opportunities
Format results as a prioritized list:

```
🎯 Opportunities Found: {count}

1. {Title} at {Company}
   Type: {job|cohort|hackathon}
   Source: {url}
   Match Score: {score}

2. {Title} at {Company}
   Type: {type}
   Source: {url}
   Match Score: {score}
```

### Step 3: Suggest Next Steps
- "Want me to run a recon on any of these companies?" → use `youget-recon`
- "Want me to build a strategy for one of these?" → use `youget-strategy`

## Rules
- Present opportunities in order of match score (highest first).
- Always suggest next steps after presenting the list.
- If no opportunities found, suggest the user refine their intent on the onboarding page.
