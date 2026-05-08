import { prisma } from "@oscp/db";

/** Cosine similarity for Json number[] embeddings when present. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

export async function findExistingOpportunity(url: string, title: string, userId?: string | null) {
  // Dedupe should be per-user. Different users can legitimately track the same URL.
  const byUrl = await prisma.opportunity.findFirst({ where: { url, ...(userId ? { userId } : {}) } });
  if (byUrl) return byUrl;

  const byTitle = await prisma.opportunity.findFirst({
    where: { title: { equals: title, mode: "insensitive" }, ...(userId ? { userId } : {}) },
  });
  return byTitle ?? null;
}
