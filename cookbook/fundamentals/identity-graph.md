# 🧠 The Identity Graph Pipeline

> How YouGet transforms a LinkedIn data export into a queryable social graph for strategic outreach.

---

## Overview

When a user uploads their LinkedIn export ZIP during onboarding, YouGet doesn't just store names. It builds a **directed graph** of professional relationships, annotated with institutional overlap, shared events, and role-based clustering.

This graph is the foundation for every strategy the engine selects.

---

## The Pipeline

```mermaid
graph TD
    A[LinkedIn Export ZIP] --> B[Extract Connections.csv]
    B --> C[Parse CSV Rows]
    C --> D[Normalize Names + Headlines]
    D --> E[Store in PostgreSQL via Prisma]
    E --> F[Index by Company + Education]
    F --> G{Graph Queries}
    G -->|Alumni Cluster| H[Find all RVCE grads at Onfinance]
    G -->|Company Density| I[Count connections at Stripe]
    G -->|Mutual Overlap| J[Shared connections with Target X]
```

## Step-by-Step

### 1. ZIP Extraction
The onboarding service uses `extractConnectionsCsvFromLinkedInZip()` to locate `Connections.csv` inside the LinkedIn data export archive.

### 2. CSV Parsing
Each row contains:
| Field | Example |
|---|---|
| `First Name` | Kunal |
| `Last Name` | Garg |
| `Email Address` | (often empty) |
| `Company` | Onfinance |
| `Position` | SDE Intern |
| `Connected On` | 15 Jan 2026 |
| `URL` | linkedin.com/in/ikunal04 |

### 3. Normalization
- Names are combined via `toDisplayName()` (handles suffixes, prefixes, Unicode)
- Headlines are extracted from the `Position + Company` fields
- LinkedIn URLs are validated and stored as canonical identifiers

### 4. Storage
Connections are stored in PostgreSQL via the Prisma ORM. Each node is associated with the `userId` of the person who uploaded the ZIP.

### 5. Graph Queries
The Strategy Engine queries this graph during strategy selection:

```typescript
// Find alumni cluster at a target company
const alumniAtTarget = await prisma.connection.findMany({
  where: {
    userId: currentUser.id,
    company: { contains: "Onfinance", mode: "insensitive" },
  },
});

// Count connection density
const density = alumniAtTarget.length;
// density >= 3 → "High-density cluster" → Indirect Trail strategy
// density == 1 → "Single node" → Direct strategy
// density == 0 → "Cold target" → Value-First strategy
```

---

## How It Feeds Strategy Selection

| Graph Signal | Strategy Selected | Rationale |
|---|---|---|
| 3+ connections at target company | **Indirect Alumni Trail** | Warm path exists through peers |
| 1 connection at target company | **Direct + Mention** | Reference the mutual connection |
| 0 connections, shared event detected | **Event Catalyst** | Use the event as the anchor |
| 0 connections, no shared context | **Pain-Point Solver** | Lead with technical value, not relationships |

---

## Privacy & Data Handling

- LinkedIn exports are processed in-memory and never stored as raw files
- Only structured connection data is persisted
- Users can delete their graph data at any time via the API
