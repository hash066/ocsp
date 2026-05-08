import type { UserProfile } from "@prisma/client";
import { allowSyntheticStrategyFallback, oscpStrict } from "@oscp/utils";
import { telemetry } from "../lib/telemetry";
import { prisma } from "@oscp/db";

export type StrategyHit = { tactic: string; successRate: number; context: string };

export class VectorStore {
  async searchSimilarStrategies(
    opportunityType: string,
    persona: string,
    limit = 3,
  ): Promise<StrategyHit[]> {
    const span = telemetry.startSpan("pgvector_retrieval_strategies", { opportunityType, persona });

    try {
      const results = await prisma.strategyPattern.findMany({
        where: {
          OR: [
            { situation: { contains: opportunityType, mode: "insensitive" } },
            { tactic: { contains: persona, mode: "insensitive" } },
            { tags: { hasSome: [opportunityType] } },
          ],
        },
        take: limit,
        orderBy: { createdAt: "desc" },
      });

      span.end("success", { resultsCount: results.length });
      if (results.length > 0) {
        return results.map((r) => ({
          tactic: r.tactic,
          successRate: 0.8,
          context: r.situation.slice(0, 200),
        }));
      }

      if (allowSyntheticStrategyFallback()) {
        return [
          { tactic: "warm_value_first", successRate: 0.85, context: "Founder outreach via mutual connection" },
          { tactic: "curiosity_warmup", successRate: 0.72, context: "Cold outreach to active builder" },
        ];
      }

      return [];
    } catch (e) {
      span.end("error");
      if (oscpStrict()) {
        throw e;
      }
      if (allowSyntheticStrategyFallback()) {
        return [{ tactic: "warm_value_first", successRate: 0.85, context: "Founder outreach via mutual connection" }];
      }
      return [];
    }
  }

  async searchSimilarProfiles(profileData: { name?: string }, limit = 1): Promise<UserProfile[]> {
    const span = telemetry.startSpan("pgvector_semantic_dedupe", { profileName: profileData.name });

    try {
      const name = profileData.name?.trim();
      if (!name) {
        span.end("success", { foundDuplicates: false });
        return [];
      }
      const results = await prisma.userProfile.findMany({
        where: {
          displayName: { contains: name, mode: "insensitive" },
        },
        take: limit,
      });
      span.end("success", { foundDuplicates: results.length > 0 });
      return results;
    } catch (e) {
      span.end("error");
      if (oscpStrict()) {
        throw e;
      }
      return [];
    }
  }
}

export const vectorStore = new VectorStore();
