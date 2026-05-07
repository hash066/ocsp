import { Variant } from '@repo/types';

export interface PlanCreatedPayload {
  userId: string;
  planId: string;
  tacticId: string;
  targetPersona: string;
  opportunityId?: string;
  targetPostUrl?: string;
}

export interface DraftReadyPayload {
  userId: string;
  draftId: string;
  variants: Variant[];
}

export interface DraftApprovedPayload {
  draftId: string;
  channel: string;
  recipientId: string;
}
