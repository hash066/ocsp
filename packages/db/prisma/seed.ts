/**
 * Seed StrategyPattern rows so retrieval in strict mode returns real DB-backed tactics (demo / prod).
 * Run: `pnpm db:seed` from repo root (requires Postgres + migrate).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const patterns = [
    {
      situation: "Cold outreach to a technical builder who posts about agents and RAG.",
      tactic: "warm_value_first",
      steps: [{ step: 1, action: "Anchor on a specific post or repo artifact they shipped." }],
      examples: [{ snippet: "The retrieval tracing you added in issue #412 maps cleanly to how we prove provenance." }],
      tags: ["builder", "cold", "technical"],
      sourceUrl: "https://internal.oscp/seed/builder-cold",
      dedupeKey: "seed_pattern_builder_cold_v1",
    },
    {
      situation: "Hackathon teammate discovery — skill gap across CV + ML.",
      tactic: "collaborative_builder",
      steps: [{ step: 1, action: "Name the gap (skill), cite mutual graph if present." }],
      examples: [{ snippet: "We're one CV-heavy teammate short for the vision track — your PyTorch work fits." }],
      tags: ["hackathon", "collaboration"],
      dedupeKey: "seed_pattern_hackathon_collab_v1",
    },
    {
      situation: "Warm intro via mutual connection or alumni overlap.",
      tactic: "warm_intro",
      steps: [{ step: 1, action: "Lead with the mutual or shared community within two sentences." }],
      examples: [{ snippet: "Sarah suggested I reach out — we both shipped tooling around observability for agents." }],
      tags: ["warm", "referral"],
      dedupeKey: "seed_pattern_warm_intro_v1",
    },
  ];

  for (const p of patterns) {
    await prisma.strategyPattern.upsert({
      where: { dedupeKey: p.dedupeKey },
      create: {
        situation: p.situation,
        tactic: p.tactic,
        steps: p.steps,
        examples: p.examples,
        tags: p.tags,
        sourceUrl: p.sourceUrl,
        dedupeKey: p.dedupeKey,
      },
      update: {
        situation: p.situation,
        tactic: p.tactic,
        steps: p.steps,
        examples: p.examples,
        tags: p.tags,
        sourceUrl: p.sourceUrl,
      },
    });
  }

  console.info(`[seed] upserted ${patterns.length} strategy patterns`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
