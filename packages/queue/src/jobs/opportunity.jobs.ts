import { z } from "zod";

export const OpportunityPipelineJobSchema = z.object({
  userId: z.string().optional(),
  seedQuery: z.string().min(1),
  maxResults: z.number().int().min(1).max(50).default(10),
  traceId: z.string().optional(),
});

export type OpportunityPipelineJob = z.infer<typeof OpportunityPipelineJobSchema>;
