export interface Variant {
  id: string;
  style: string;
  content: string;
  rationale: string;
  confidenceScore: number;
  sequenceStep: number;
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
