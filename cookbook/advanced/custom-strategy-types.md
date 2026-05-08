# 🚀 Custom Strategy Types

> Define your own outreach strategies beyond the built-in Direct, Indirect, and Trail pipelines.

---

## Built-In Strategy Types

| Type | Flow | Use Case |
|---|---|---|
| `direct_outreach` | User → Target | Strong proof of work, shared context |
| `indirect_alumni` | User → Peer → Target | Alumni network available |
| `event_catalyst` | User → Target (event anchor) | Recent shared event |
| `value_first` | User → Target (with free resource) | No shared context, lead with value |
| `long_game_nurture` | User → Target (5-touch sequence) | High-value, zero context |

## Defining a Custom Strategy

The Strategy Engine selects strategies based on a scoring function. You can extend this by adding new strategy types to the strategy registry.

### Strategy Interface

```typescript
interface StrategyDefinition {
  id: string;
  name: string;
  description: string;

  // Scoring function: higher score = better match for this context
  score(context: StrategyContext): number;

  // Which channels this strategy uses, in order
  channels: ("linkedin_dm" | "email" | "whatsapp" | "github_pr")[];

  // Message style from the taxonomy
  defaultStyle: "cracked_competence" | "hyper_specific" | "value_first" | "relationship_build";

  // Number of touchpoints in the sequence
  touchpoints: number;

  // Minimum graph signals required
  requiredSignals: string[];
}
```

### Example: The "Reverse Recruiter" Strategy

```typescript
const reverseRecruiter: StrategyDefinition = {
  id: "reverse_recruiter",
  name: "Reverse Recruiter",
  description: "Target a company's recruiter first, then get forwarded to the hiring manager",

  score(context) {
    // High score if: recruiter found in graph, no direct HM connection
    const hasRecruiter = context.connections.some(c =>
      c.headline.toLowerCase().includes("recruiter") &&
      c.company === context.targetCompany
    );
    const hasHM = context.connections.some(c =>
      c.headline.toLowerCase().includes("hiring manager") &&
      c.company === context.targetCompany
    );
    if (hasRecruiter && !hasHM) return 0.85;
    return 0.1;
  },

  channels: ["linkedin_dm", "email"],
  defaultStyle: "value_first",
  touchpoints: 2,
  requiredSignals: ["recruiter_in_graph"],
};
```

## Registering Custom Strategies

Add your strategy definition to `services/strategy-engine/src/strategies/` and register it in the strategy selector. The engine will automatically include it in the scoring process during strategy selection.
