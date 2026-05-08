# OpenClaw Skills — YouGet Networking Agent

> This workspace provides 5 skills that turn OpenClaw into a professional networking agent.

## Skills Index

| Skill | Description | Endpoint |
|---|---|---|
| [`youget-recon`](./skills/youget-recon/SKILL.md) | Identity graph recon before outreach | `GET :3020/connections/people` |
| [`youget-strategy`](./skills/youget-strategy/SKILL.md) | Strategy selection + personality classification | `POST :3030/api/v1/strategy/plan` |
| [`youget-draft`](./skills/youget-draft/SKILL.md) | Anti-AI message generation | `POST :3011/v1/drafts/generate` |
| [`youget-dispatch`](./skills/youget-dispatch/SKILL.md) | Multi-channel delivery (LinkedIn/Email/WhatsApp) | `POST :3050/dispatch/send` |
| [`youget-opportunities`](./skills/youget-opportunities/SKILL.md) | Lead discovery + opportunity pipeline | `GET :3010/api/v1/opportunities` |

## Typical Flow

```
User: "Find opportunities at Onfinance"
  → youget-opportunities (discovers leads)

User: "Run a recon on Onfinance"
  → youget-recon (scans identity graph for connections)

User: "Reach out to the CTO via alumni"
  → youget-strategy (selects Indirect Alumni Trail, confidence 0.87)

User: "Draft the message"
  → youget-draft (generates anti-AI human-sounding message)

User: "Send it"
  → youget-dispatch (delivers via LinkedIn DM)
```

## Architecture

```
OpenClaw Gateway (port 3000)
  ↓ (routes user intent to skill)
YouGet Skills (SKILL.md files)
  ↓ (HTTP calls to local services)
YouGet Microservices (ports 3010-3080)
  ↓ (BullMQ + Redis + PostgreSQL)
Multi-Channel Dispatch
```
