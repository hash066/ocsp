# 🤝 Contributing to the YouGet Cookbook

We welcome new recipes, templates, and case studies! Here's how to contribute.

---

## Recipe Format

Every recipe in `cookbook/recipes/` should follow this structure:

```markdown
# 🍲 Recipe: [Name]
> **Difficulty:** ⭐-⭐⭐⭐ | **Strategy Type:** Direct/Indirect | **Channels:** LinkedIn DM, Email, etc.

## 📝 When to Use This
Brief description of the scenario this recipe addresses.

## 💬 The Prompt
> Exact text the user types into YouGet's console.

## 🧠 Agent Reasoning Trace
What the Agent Console shows during execution. Use code blocks.

## 📦 Expected Output
The actual draft message(s) generated.

## 🔄 Variations & Tweaks
Alternative approaches or prompt modifications.

## ⚠️ Common Mistakes
What NOT to do with this recipe.
```

---

## Submission Guidelines

1. **One recipe per PR.** Keep it focused.
2. **Include a real scenario.** Don't write abstract theory. Show a specific target, company, and context.
3. **Show the agent trace.** Every recipe must include what the Agent Console would display.
4. **Follow the Anti-AI Manifesto.** All example messages must comply with `fundamentals/anti-ai-manifesto.md`.
5. **Test your prompt.** Run it through the YouGet workspace before submitting.

---

## File Naming

- Recipes: `cookbook/recipes/kebab-case-name.md`
- Templates: `cookbook/templates/channel-type-templates.md`
- Case Studies: `cookbook/case-studies/company-or-scenario-name.md`

---

## Code of Conduct

- No real personal data in examples. Use realistic but fictional names for targets.
- Don't submit recipes that encourage spam or harassment.
- All contributions are licensed under the project's existing license.
