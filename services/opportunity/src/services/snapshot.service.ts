import { createHash } from "node:crypto";
import type { Prisma } from "@oscp/db";
import { prisma } from "@oscp/db";

export async function storeRawSnapshot(
  url: string,
  source: string,
  body: string,
  metadata: Record<string, unknown>,
) {
  const contentHash = createHash("sha256").update(body).digest("hex");
  const meta = metadata as Prisma.InputJsonValue;
  return prisma.rawSnapshot.upsert({
    where: {
      url_contentHash: { url, contentHash },
    },
    create: {
      url,
      source,
      contentHash,
      body,
      metadata: meta,
    },
    update: {
      body,
      metadata: meta,
    },
  });
}
