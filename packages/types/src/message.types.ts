export interface Variant {
  id: string;
  channel?: "email" | "linkedin_dm";
  style: string;
  subject?: string;
  content: string;
  rationale: string;
  confidenceScore: number;
  sequenceStep: number;
  scoreBreakdown?: Record<string, number>;
  recommended?: boolean;
}

export interface Draft {
  id: string;
  planId: string;
  userId: string;
  variants: Variant[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}
