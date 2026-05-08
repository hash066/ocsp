import { z } from "zod";

export const IntentCreatedPayloadSchema = z.object({
  intentId: z.string(),
  userId: z.string(),
  rawText: z.string(),
});

export type IntentCreatedPayload = z.infer<typeof IntentCreatedPayloadSchema>;

export const IntentNormalizedPayloadSchema = z.object({
  intentId: z.string(),
  userId: z.string(),
  tags: z.array(z.string()),
});

export type IntentNormalizedPayload = z.infer<typeof IntentNormalizedPayloadSchema>;
