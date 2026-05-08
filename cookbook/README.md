# 📖 YouGet Strategic Cookbook

> **25+ battle-tested strategies, templates, and architectural guides for autonomous professional networking.**

```
  Intent → Graph Scan → Strategy Selection → Draft Generation → Multi-Channel Dispatch
```

YouGet isn't a message generator. It's a **context-aware orchestration engine** that correlates your identity graph (LinkedIn connections, GitHub repos, event history) with target profiles to select and execute the optimal outreach strategy.

This cookbook shows you exactly how to use it.

---

## 🏗️ Architecture

```mermaid
graph LR
    A[Your Intent] --> B[Identity Graph]
    B --> C{Strategy Engine}
    C -->|Direct| D[Cracked Competence Draft]
    C -->|Indirect| E[Alumni Trail Sequence]
    C -->|Nurture| F[30-Day Multi-Touch]
    D --> G[LinkedIn DM / Email / WhatsApp]
    E --> G
    F --> G
```

> Full architecture with service-level diagrams → [`fundamentals/architecture.md`](./fundamentals/architecture.md)

---

## 📚 Table of Contents

### 🏗️ Fundamentals — *Understand the engine*
| Guide | Description |
|---|---|
| [The Art of Strategic Prompting](./fundamentals/strategic-prompts.md) | Intent + Context + Direction = results |
| [Identity Graph Pipeline](./fundamentals/identity-graph.md) | How LinkedIn CSV becomes a queryable social graph |
| [Personality Engine](./fundamentals/personality-engine.md) | How we classify targets: Hustler, Visionary, Operator, Relational, Technical |
| [**Anti-AI Manifesto**](./fundamentals/anti-ai-manifesto.md) | 🔥 Why our messages don't sound like ChatGPT |
| [Service Architecture](./fundamentals/architecture.md) | Full Mermaid diagrams of the microservice pipeline |

### 🍲 Recipes — *Execute strategies*
| Recipe | Difficulty | Strategy | Channels |
|---|---|---|---|
| [The Builder Handoff](./recipes/direct-founder-pitch.md) | ⭐⭐ | Direct | LinkedIn DM |
| [The Indirect Alumni Trail](./recipes/indirect-alumni-trail.md) | ⭐⭐⭐ | Indirect | LinkedIn DM → LinkedIn DM |
| [The Pain-Point Solver](./recipes/pain-point-solver.md) | ⭐⭐ | Direct | Email, LinkedIn |
| [The Event Catalyst](./recipes/event-catalyst.md) | ⭐⭐ | Direct | LinkedIn DM, Email |
| [**The Open-Source Trojan**](./recipes/open-source-trojan.md) | ⭐⭐⭐ | Direct | GitHub PR → LinkedIn DM |
| [The VC Reverse Scout](./recipes/vc-scout-reverse.md) | ⭐⭐⭐ | Indirect | LinkedIn DM → Email |
| [The 30-Day Nurture](./recipes/30-day-nurture.md) | ⭐⭐⭐ | Long Game | LinkedIn + Email |
| [The Cofounder Matchmaker](./recipes/cofounder-matchmaker.md) | ⭐⭐ | Direct | LinkedIn DM |
| [Stealth LinkedIn Recon](./recipes/stealth-linkedin-recon.md) | ⭐ | Recon | None (pre-strategy) |
| [**Multi-Channel Blitz**](./recipes/multi-channel-blitz.md) | ⭐⭐⭐ | Coordinated | LinkedIn + Email + WhatsApp |

### 🚀 Advanced — *Power user patterns*
| Guide | Description |
|---|---|
| [Custom Strategy Types](./advanced/custom-strategy-types.md) | Define your own strategy pipelines |
| [Webhook Integrations](./advanced/webhook-integrations.md) | Connect pipeline events to Slack, Discord, Notion |
| [Batch Outreach](./advanced/batch-outreach.md) | Run strategies across 50+ targets with rate limiting |
| [LLM Tuning Guide](./advanced/llm-tuning-guide.md) | Customize message-gen to match your writing voice |

### 📋 Case Studies — *See it in action*
| Study | Scenario |
|---|---|
| [PayPal VP Outreach](./case-studies/paypal-vp-outreach.md) | Direct engineering pitch to a VP with shared event context |
| [Onfinance Alumni Trail](./case-studies/onfinance-alumni-trail.md) | The Kunal → CTO warm handoff pipeline |
| [YC Hackhouse Entry](./case-studies/yc-hackhouse-entry.md) | Breaking into a YC SUS-style cohort via graph correlation |

### 📝 Templates — *Copy, paste, ship*
| Template Pack | Count |
|---|---|
| [LinkedIn DM Templates](./templates/linkedin-dm-templates.md) | 10+ templates by persona type |
| [Cold Email Templates](./templates/cold-email-templates.md) | 8+ templates by opportunity type |
| [WhatsApp Templates](./templates/whatsapp-templates.md) | 5+ async follow-up templates |
| [Sequence Frameworks](./templates/sequence-frameworks.md) | 3 complete multi-touch blueprints |

---

## 🚀 Quick Start

**Step 1:** Complete onboarding with your LinkedIn export ZIP and resume.

**Step 2:** Open the Agent Console and try this prompt:
```
Analyze Onfinance for networking. Find alumni from my college working there.
Start by asking them about the trial project before reaching out to the CTO.
```

**Step 3:** Watch the agent correlate your graph, select the Indirect Alumni Trail strategy, and generate a draft.

---

## 📖 Theory Reference

The full outreach philosophy, style taxonomy, and prompt engineering guide lives in [`COLD OUTREACH MEGA-GUIDE.md`](../services/message-gen/COLD%20OUTREACH%20MEGA-GUIDE.md). The cookbook translates that theory into actionable recipes.

---

## 🤝 Contributing

Want to add a recipe? See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the format and submission guidelines.
