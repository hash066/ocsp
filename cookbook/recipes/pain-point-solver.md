# 🍲 Recipe: The Pain-Point Solver

> **Difficulty:** ⭐⭐ | **Strategy Type:** Direct (Value-First) | **Channels:** Email, LinkedIn DM

## 📝 When to Use This
You noticed a company's technical blog, tweet, or GitHub issue about a challenge they're struggling with. Instead of saying "I want a job," you **lead with a solution** to their actual problem.

This flips the power dynamic: you're not asking for something, you're offering something.

---

## 💬 The Prompt
```
Target the Head of Engineering at [Company]. Reference their recent
technical blog post on [Topic]. Correlate my project [Project Name]
where I implemented a similar solution using [Technology]. Draft a
solution-first message.
```

## 🧠 Agent Reasoning Trace
```
[Agent] Scanning target's public content...
[Agent] Blog post detected: "[Company] Blog — Scaling Our Event Pipeline"
        Published: 3 days ago
        Key challenge: Partition key design causing hot spots at scale
[Agent] Correlating with user's assets...
[Agent] Match found: User's GitHub repo "distributed-cache-layer"
        Relevance: 0.82 (addresses similar partition strategy)
[Agent] Personality classification: Operator/Builder
        (Based on: Technical blog author, GitHub activity, no fluff content)
[Agent] Strategy: Pain-Point Solver — Direct Value-First
[Agent] Hook: Technical insight + working implementation
[Agent] Generating draft...
```

## 📦 Expected Output

**LinkedIn DM:**
> Hey [Name], read your post on scaling the event pipeline. The partition key hot-spotting problem you described is exactly what we hit 6 months ago. We ended up with a hybrid approach — consistent hashing for the top 1% of keys, round-robin for the long tail.
>
> I open-sourced the implementation here: [repo link]. Might save your team some exploration time. Let me know if it's useful.

**Email (longer variant):**
> Subject: Re: your event pipeline scaling post — I built a fix for this
>
> Hi [Name],
>
> Your recent post about partition key hot-spotting resonated. I ran into the same problem building a distributed cache layer for [Project] and spent 2 weeks testing different strategies.
>
> The approach that worked: consistent hashing for hot keys (top 1% by volume) with round-robin fallback. Throughput went from 12k to 140k events/sec with no hot-spot degredation.
>
> The repo is public: [link]. Tests include the exact scenario you described. Happy to walk through the tradeoffs if it's helpful.
>
> [Your Name]

---

## 🔄 Variations
- **The Demo Builder:** Instead of referencing an existing project, build a quick prototype that solves their specific problem. ("I spent 2 hours putting together a proof-of-concept for your webhook retry issue.")
- **The Data Gift:** Compile publicly available benchmark data relevant to their challenge and share it.
- **The Bug Report:** Find an actual bug in their product or open-source code, fix it, and reference the fix.

## ⚠️ Common Mistakes
- **Don't be vague.** "I have experience with scaling" is worthless. Cite specific numbers, repos, and approaches.
- **Don't pitch yourself.** Pitch the *solution*. Let them connect the dots.
- **Don't reference a blog post from 2 years ago.** The pain point needs to be current.
- **Don't mansplain.** Frame it as "here's what worked for us" not "here's what you should do."
