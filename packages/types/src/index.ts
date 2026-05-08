/** Shared surface types — prefer Prisma-generated types from `@oscp/db` where possible. */
export type ISODateString = string;

/** Draft variant shape used by message-gen and queue payloads (`draft.ready`). */
export interface Variant {
  id?: string;
  style: string;
  content: string;
  rationale?: string | null;
  sequenceStep?: number;
  confidenceScore?: number;
  humanLikenessScore?: number;
}
