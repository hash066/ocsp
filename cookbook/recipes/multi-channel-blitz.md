# 🍲 Recipe: Multi-Channel Blitz

> **Difficulty:** ⭐⭐⭐ | **Strategy Type:** Coordinated | **Channels:** LinkedIn DM + Email + WhatsApp

## 📝 When to Use This
You have a **time-sensitive opportunity** (application deadline, event follow-up window, hiring freeze ending) and need to maximize visibility across multiple channels simultaneously. Each channel carries a different tone and purpose.

This is the S-tier strategy. Use sparingly.

---

## 💬 The Prompt
```
Target [Name] at [Company]. Deadline is in 5 days.
Run a coordinated multi-channel blitz: LinkedIn DM (professional hook),
Email (detailed value prop), WhatsApp (casual follow-up).
Stagger across 48 hours. Reference my hackathon win and GitHub portfolio.
```

## 🧠 Agent Reasoning Trace
```
[Agent] Target: [Name], Hiring Manager at [Company]
[Agent] Deadline detected: 5 days. Activating accelerated pipeline.
[Agent] Multi-channel strategy selected: 3-channel coordinated blitz
[Agent] Channel plan:
        T+0h:  LinkedIn DM  — Professional hook (90 words)
        T+12h: Email        — Detailed value prop (120 words)
        T+36h: WhatsApp     — Casual nudge (40 words)
[Agent] Tone calibration:
        LinkedIn: Professional, proof-of-work forward
        Email:    Detailed, solution-oriented
        WhatsApp: Informal, conversational
[Agent] Generating 3 channel-optimized payloads...
```

## 📦 Expected Output

### Channel 1: LinkedIn DM (T+0h)
```
[Agent] Channel: LinkedIn DM | Max: 90 words | Tone: Professional
```

> Hey [Name], I saw the [Role] opening at [Company]. I placed Top 15 globally in the Google Cloud Agentic Hackathon last week and I've been building production systems in TypeScript/Rust for the past year. My GitHub has the receipts: [link].
>
> I think there's a strong fit with what your team is building. Worth a quick look?

---

### Channel 2: Email (T+12h)
```
[Agent] Channel: Email | Max: 120 words | Tone: Solution-oriented
```

> Subject: Re: [Role] — hackathon winner + infra builder
>
> Hi [Name],
>
> I sent you a note on LinkedIn but wanted to share more context here.
>
> I recently placed Top 15 out of 2,400 teams in the Google Cloud Agentic Hackathon. The project was a real-time orchestration engine for multi-agent workflows, built in TypeScript with Redis-backed job queues and Prisma ORM.
>
> I noticed [Company] is scaling its [product/service]. The architectural patterns I used (event-driven microservices, BullMQ orchestration) map directly to what you're building.
>
> Happy to walk through the codebase if it's useful. No pressure either way.
>
> [Your Name]

---

### Channel 3: WhatsApp (T+36h)
```
[Agent] Channel: WhatsApp | Max: 40 words | Tone: Casual
```

> Hey [Name], just following up on my LinkedIn message and email from earlier this week. Totally understand if it's not the right time. Let me know if you'd like me to send over the repo link.

---

## ⚠️ Coordination Rules

| Rule | Why |
|---|---|
| **Never send all 3 at once** | It feels like spam. Stagger by 12-36 hours. |
| **LinkedIn goes first** | It's the most expected channel for professional outreach. |
| **Email provides depth** | Use it for details that don't fit in a DM. |
| **WhatsApp is the gentle nudge** | Only use if you have their number or it's culturally appropriate. |
| **Each message must stand alone** | Don't reference the other channels. Each message should make sense independently. |
| **Reference consistency** | All 3 should mention the same proof-of-work, but with different framing. |

## ⚠️ Common Mistakes
- **Don't use all 3 channels for every target.** Reserve this for high-priority, time-sensitive opportunities.
- **Don't copy-paste across channels.** Each channel has its own tone and length constraint.
- **Don't send WhatsApp to someone you've never spoken to.** It only works for warm-ish contacts or cultures where WhatsApp is the primary business channel.
