/** Shared surface types — prefer Prisma-generated types from `@oscp/db` where possible. */
export type ISODateString = string;

/** Draft variant shape used by message-gen and queue payloads (`draft.ready`). */
export interface Variant {
  id?: string;
  /** email | linkedin_dm (more can be added later) */
  channel?: "email" | "linkedin_dm";
  style: string;
  /** Email-only subject (ignored for linkedin_dm) */
  subject?: string;
  content: string;
  rationale?: string | null;
  sequenceStep?: number;
  confidenceScore?: number;
  humanLikenessScore?: number;
  scoreBreakdown?: Record<string, number>;
  recommended?: boolean;
}
