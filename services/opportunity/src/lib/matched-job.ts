import { prisma } from "@oscp/db";

/** Payload shape for BullMQ `opportunity.matched` jobs (strategy-engine worker). */
export async function buildOpportunityMatchedJobData(
  opportunityId: string,
  userId: string,
  graphData: Record<string, unknown> = {},
) {
  const opp = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opp) {
    throw new Error(`Opportunity not found: ${opportunityId}`);
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
  });

  const meta = (opp.metadata ?? {}) as Record<string, unknown>;
  const opportunityType =
    typeof meta.opportunityType === "string"
      ? meta.opportunityType
      : typeof meta.type === "string"
        ? meta.type
        : "discovery";

  const targetPersona =
    meta.targetPersona && typeof meta.targetPersona === "object"
      ? meta.targetPersona
      : { type: "builder", name: "Target" };

  return {
    opportunityId: opp.id,
    opportunityType,
    opportunityData: {
      name: opp.title,
      url: opp.url,
      summary: opp.summary,
      targetPersona,
      targetPostUrl: typeof meta.targetPostUrl === "string" ? meta.targetPostUrl : undefined,
      signals: meta.signals,
    },
    userId,
    userData: {
      name: profile?.displayName,
      email: profile?.email,
    },
    graphData,
  };
}
