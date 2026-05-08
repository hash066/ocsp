# 🎯 The Personality Engine

> How YouGet classifies outreach targets into personality archetypes to select the right tone, hook, and channel.

---

## Why Personality Matters

A VP of Engineering at PayPal responds to different signals than a YC founder building in public. Sending the same message to both is a waste of everyone's time.

YouGet's Strategy Engine classifies every target into one of **5 personality archetypes** based on their public signals, then selects the message style that matches.

---

## The 5 Archetypes

### 🏃 Hustler / Direct
**Signals:** Posts about revenue, growth metrics, shipping speed. Uses short sentences. Active on X/Twitter.

**What they respond to:**
- Metrics and proof of work upfront
- Short, punchy messages
- "I built X in 3 days" energy

**Style:** Cracked Competence or Value-First

---

### 🔭 Visionary
**Signals:** Posts about mission, long-term impact, industry transformation. Shares thought pieces and podcast appearances.

**What they respond to:**
- Alignment with their thesis
- Big-picture thinking
- "I read your piece on X and applied it to Y"

**Style:** Hyper-Specific Content Hook

---

### 🔧 Operator / Builder
**Signals:** Posts about architecture decisions, stack choices, system design. Active on GitHub. Writes technical blog posts.

**What they respond to:**
- Technical specifics (not buzzwords)
- References to their actual code or architecture
- "I noticed your approach to X in the v2.3 migration"

**Style:** Hyper-Specific or Value-First

---

### 🤝 Relational
**Signals:** Posts about team culture, mentorship, community events. Engages warmly with comments. Shares personal stories.

**What they respond to:**
- Shared experiences and mutual connections
- Warmth and authenticity
- Long-game relationship building

**Style:** Relationship-Build (Long Game)

---

### 💻 Technical
**Signals:** Minimal social presence. Primarily active through code contributions, PRs, and technical forums. Few or no LinkedIn posts.

**What they respond to:**
- Plain text, zero fluff
- Direct code references, PRs, or architecture questions
- "I submitted a PR fixing X in your repo"

**Style:** Cracked Competence (Technical variant)

---

## Classification Logic

```mermaid
graph TD
    A[Target Profile Signals] --> B{Posts about revenue/growth?}
    B -->|Yes| C[🏃 Hustler]
    B -->|No| D{Posts about mission/vision?}
    D -->|Yes| E[🔭 Visionary]
    D -->|No| F{Posts about architecture/code?}
    F -->|Yes| G[🔧 Operator]
    F -->|No| H{Active community engagement?}
    H -->|Yes| I[🤝 Relational]
    H -->|No| J[💻 Technical]
```

## Cross-Reference: Archetype → Opportunity Type

| | Cohort/Hackhouse | Founder-Led Hiring | Team Formation |
|---|---|---|---|
| **Hustler** | Speed + obsession | Autonomous execution | Complementary velocity |
| **Visionary** | Mission alignment | Problem-space depth | Shared thesis |
| **Operator** | Stack compatibility | Architecture proof | System-level thinking |
| **Relational** | Community fit | Culture alignment | Team chemistry |
| **Technical** | Code quality | Repo contributions | PR-based proof |

---

## How It Connects to Message Gen

The Strategy Engine passes the classified archetype to the message-gen service as part of the `StrategyPlan`. The message-gen LLM then selects the appropriate hook style, tone, and length from the [`COLD OUTREACH MEGA-GUIDE.md`](../../services/message-gen/COLD%20OUTREACH%20MEGA-GUIDE.md).

```json
{
  "targetPersonality": "operator",
  "strategyType": "direct_outreach",
  "messageStyle": "hyper_specific",
  "channel": "linkedin_dm",
  "maxWords": 90
}
```
