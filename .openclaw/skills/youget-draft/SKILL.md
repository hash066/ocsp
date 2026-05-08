---
name: youget-draft
description: >
  Generate a human-sounding outreach message draft using the YouGet message
  generation service. Enforces strict anti-AI rules: no em-dashes, no buzzwords
  like "delve" or "leverage", mandatory contractions, and channel-specific
  length limits. Returns 2-3 draft variants with confidence scores.
  Use this after youget-strategy has selected a strategy plan.
version: 1.0.0
---

# YouGet Draft — Anti-AI Message Generation

## When to Use
- After `youget-strategy` has generated a strategy plan and the user approved it
- User explicitly asks to "draft a message", "write a DM", "compose an email"

## Workflow

### Step 1: Generate Drafts
Send the strategy plan to Message Gen:

```
POST http://localhost:3011/v1/drafts/generate
Content-Type: application/json

{
  "planId": "{from strategy plan}",
  "userId": "{user id}",
  "strategy": "{strategy type}",
  "targetName": "{target name}",
  "targetCompany": "{company}",
  "channel": "{linkedin_dm | email | whatsapp}",
  "messageStyle": "{cracked_competence | hyper_specific | value_first | relationship_build}"
}
```

### Step 2: Present Draft Variants
Show the user 2-3 variants:

```
📝 Draft Variant 1 (Recommended — Confidence: 0.87)
─────────────────────────
{draft text}
─────────────────────────

📝 Draft Variant 2 (Confidence: 0.72)
─────────────────────────
{draft text}
─────────────────────────
```

### Step 3: Get Approval
Ask: "Which variant do you want to send? Or should I revise?"

## Anti-AI Rules (STRICT)
These MUST be enforced in every draft:
- ❌ NO em-dashes (—). Use commas or periods.
- ❌ NO words: "delve", "tapestry", "leverage", "unlock", "navigate", "synergy"
- ❌ NO openers: "Hope this finds you well", "I came across your profile"
- ✅ USE contractions: "I'm" not "I am", "I'd" not "I would"
- ✅ Channel limits: LinkedIn DM ≤ 90 words, Email ≤ 125 words, WhatsApp ≤ 60 words

## Rules
- NEVER send a draft without user approval.
- If the draft contains any banned words or patterns, regenerate it.
- After approval, suggest using `youget-dispatch` to send.
