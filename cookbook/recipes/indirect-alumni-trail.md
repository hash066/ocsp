# 🍲 Recipe: The Indirect Alumni Trail

**Goal:** Enter a high-growth startup via a peer-to-peer referral rather than a cold application.

---

## 📝 Problem Statement
Founders often ignore cold DMs from juniors. However, they almost always listen to internal referrals from their current engineering team.

## 💬 The Prompt
> "I want to join [Startup Name]. Identify all RVCE alumni working there. Start by asking them about the internal trial project parameters before reaching out to the CTO."

## ⚙️ Agent Logic
1.  **Graph Correlation:** Scans your LinkedIn CSV/ZIP import for people with matching `Education` fields (RVCE).
2.  **Workflow Pivot:** Instead of drafting a CTO message, it drafts a "Peer Inquiry" message to the alumni.
3.  **Strategy Delay:** The agent marks the workflow as "Awaiting Interaction" until the peer responds.
4.  **Strategic Handoff:** Once the response is intercepted, the agent pivots to a "Warm CTO Intro."

## 📦 Expected Output
> **Agent Console:** *"Cluster Identified: RVCE Alumni Hub. Context: Shared YC SUS event with [Name]. Optimization: Indirect Trail. Initiating peer engagement."*

---

## 💡 Pro Tip
Use this for companies where you have at least 2+ alumni connections for maximum probability of a response.
