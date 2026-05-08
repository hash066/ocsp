import type { Variant } from "@oscp/types";
import { z } from "zod";

export interface PlanCreatedPayload {
  userId: string;
  planId: string;
  tacticId: string;
  targetPersona: string;
  opportunityId?: string;
  targetPostUrl?: string;
}

export const PlanCreatedPayloadSchema = z.object({
  userId: z.string(),
  planId: z.string(),
  tacticId: z.string(),
  targetPersona: z.string(),
  opportunityId: z.string().optional(),
  targetPostUrl: z.string().optional(),
});

export interface DraftReadyPayload {
  userId: string;
  draftId: string;
  variants: Variant[];
}

export const DraftApprovedPayloadSchema = z.object({
  draftId: z.string(),
  channel: z.string(),
  /** Person id, opaque id, or literal email when channel is email/gmail */
  recipientId: z.string(),
  /** Overrides recipient resolution — use when recipientId is not an email */
  recipientEmail: z.string().email().optional(),
  subject: z.string().optional(),
  /** Optional: choose a specific draft variant */
  variantId: z.string().optional(),
  /** Optional: tracking attempt id (approved→queued→sending→sent/failed) */
  attemptId: z.string().optional(),
  /** Optional: propagate opportunity for reporting */
  opportunityId: z.string().optional(),
});

export type DraftApprovedPayload = z.infer<typeof DraftApprovedPayloadSchema>;
