# 🍲 Recipe: Stealth LinkedIn Recon

> **Difficulty:** ⭐ | **Strategy Type:** Pre-Strategy (Recon) | **Channels:** None (analysis only)

## 📝 When to Use This
Before sending ANY outreach, run a recon phase. YouGet scans your identity graph and the target's public profile to surface every possible connection point. This intel feeds directly into strategy selection.

Think of this as loading the gun before pulling the trigger.

---

## 💬 The Prompt
```
Run a full recon on [Target Name] at [Company].
Don't send anything yet. Just show me every connection point,
shared context, and strategic angle available.
```

## 🧠 Agent Reasoning Trace
```
[Agent] Initiating recon phase for: [Target Name], CTO at [Company]
[Agent] Running identity graph correlation...

═══ RECON REPORT ═══

📊 Connection Density:
   Direct connections at [Company]: 4
   ├── Kunal Garg (SDE Intern) — Connected 3 months ago
   ├── Aditi Sharma (Data Engineer) — Connected 1 year ago
   ├── Rahul Verma (Backend Intern) — Connected 6 months ago
   └── Sneha R (QA Lead) — Connected 2 years ago

🎓 Institutional Overlap:
   Shared education: RVCE (3 alumni matches)
   Shared groups: None detected

📅 Event Correlation:
   YC SUS Bangalore — Both attended (May 2026)
   India Digital Summit — Target spoke, you attended (April 2026)

🔗 Mutual Connections (2nd degree):
   [Investor Name] — Connected to both you and target
   [Mentor Name] — Connected to both you and target

📝 Target's Recent Activity:
   LinkedIn: Posted about "scaling fintech infra" (2 days ago)
   GitHub: 47 contributions this month (active builder)
   Blog: No recent posts

🎯 Personality Classification: Operator/Builder
   Confidence: High (based on GitHub activity + technical posts)

📋 Strategic Angles Available:
   1. Indirect Alumni Trail (via Kunal Garg) — HIGH confidence
   2. Event Catalyst (YC SUS mutual attendance) — MEDIUM confidence
   3. Direct Technical (reference their GitHub activity) — MEDIUM confidence
   4. Pain-Point Solver (reference scaling post) — LOW confidence

[Agent] Recon complete. Awaiting strategy selection...
```

## 📦 Expected Output
A structured recon report (as shown above) that the user reviews before choosing which strategy to execute. No messages are sent during recon.

---

## 🔄 Variations
- **Batch Recon:** Run recon on 10+ targets at a company to find the optimal entry point.
- **Competitive Recon:** Compare recon reports across 3 companies to prioritize where you have the strongest graph.
- **Temporal Recon:** Re-run recon weekly to detect new connection points or activity changes.

## ⚠️ Common Mistakes
- **Don't skip recon for "obvious" targets.** You might miss a 2nd-degree connection that changes everything.
- **Don't over-analyze.** Recon should take 30 seconds. If the report shows a clear angle, execute immediately.
