# 🏗️ The Art of Strategic Prompting

A successful **YouGet** prompt is more than just a request; it's a strategic directive. Unlike generic AI, YouGet uses three key components to execute your intent.

## 1. Intent (The User's Goal)
Be specific about *what* you want to achieve. 
*   **Weak:** "Help me get a job at Stripe."
*   **Strong:** "Analyze the Payments Infrastructure team at Stripe. I want to meet the hiring manager and mention my experience with high-concurrency Rust systems."

## 2. Context (The Source of Truth)
Provide the *anchor* for the relationship.
*   **Shared Events:** "We both attended the India Digital Summit."
*   **Mutual Connections:** "We both work with [Name] at RVCE."
*   **Public Assets:** "Reference my blog post on distributed databases."

## 3. Direction (The Workflow Style)
Tell the agent *how* to approach the target.
*   **Direct Outreach:** High-confidence, solution-first pitch.
*   **Indirect Trail:** Warm intro through a peer or alumni first.
*   **Information Gathering:** Querying for project details before a pitch.

---

## 💡 Pro Tip
Always include your **Proof of Work** metrics (e.g., "Top 15 Hackathon finish", "240+ LeetCode problems"). The agent uses these as "trust signals" in the final payload.
