# 🍲 Recipe: The Open-Source Trojan Horse

> **Difficulty:** ⭐⭐⭐ | **Strategy Type:** Direct (Proof-of-Work) | **Channels:** GitHub PR → LinkedIn DM

## 📝 When to Use This
You want to work at a company that has open-source repositories. Instead of sending a cold message saying "I'm a great engineer," you **prove it** by contributing code first, then referencing the PR in your outreach.

This is the highest-conversion strategy in the cookbook. Founders and engineering leads *always* notice contributors.

---

## 💬 The Prompt
```
Target [Company]'s engineering team. Scan their open-source repos for
open issues tagged "good first issue" or "help wanted." After I submit
a PR, draft a LinkedIn DM to the Head of Engineering referencing my
contribution and asking about full-time opportunities.
```

## 🧠 Agent Reasoning Trace
```
[Agent] Scanning GitHub org: github.com/[company]
[Agent] Repositories found: 12 public repos
[Agent] Filtering for contribution opportunities...
[Agent] Match: repo/sdk-python — Issue #247: "Fix retry logic in webhook handler"
        Labels: good-first-issue, help-wanted
        Last activity: 3 days ago (active maintainers)
[Agent] Recommendation: Fork repo, fix issue, submit PR with tests.
[Agent] Post-contribution strategy: Direct Technical Outreach
[Agent] Target personality classification: Operator/Builder
[Agent] Selected hook: "I Fixed It" (Cracked Competence variant)
[Agent] Awaiting PR merge confirmation to generate outreach draft...
```

## 📦 Expected Output

**Pre-PR Briefing:**
> Repository: `company/sdk-python`
> Issue: #247 — "Webhook retry logic drops events after 3rd failure"
> Estimated fix complexity: Medium (2-4 hours)
> Test coverage required: Yes (pytest)

**Post-PR Draft (LinkedIn DM):**
> Hey [Name], I noticed the webhook retry issue in sdk-python and went ahead and submitted a fix (PR #312). Added exponential backoff with jitter and bumped the test coverage for that module.
>
> I'm looking for backend roles where I can work on exactly this kind of infra. If the team's hiring, I'd love to chat. No pressure either way.

---

## 🔄 Variations

- **The Bug Hunter:** Don't wait for labeled issues. Find a bug yourself, fix it, and reference the discovery process in your message.
- **The Docs Contributor:** For non-code roles (PM, DevRel), contribute documentation improvements instead.
- **The Multi-Repo:** Contribute to 2-3 repos over 2 weeks for maximum signal before reaching out.

## ⚠️ Common Mistakes
- **Don't submit a trivial PR** (typo fix, README formatting). It has to demonstrate real engineering skill.
- **Don't mention the PR in the same day you submit it.** Wait for it to be reviewed or merged.
- **Don't make the PR about getting hired.** The PR stands on its own merit. The outreach is separate.
