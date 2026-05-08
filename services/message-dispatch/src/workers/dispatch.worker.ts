import { createRequire } from "node:module";
import { Worker } from "bullmq";
import { prisma } from "@oscp/db";
import { DraftApprovedPayloadSchema, QUEUES } from "@oscp/queue";
import { sendGmailMessage } from "../services/gmail.js";

const require = createRequire(import.meta.url);
const Redis = require("ioredis") as new (
  arg: string,
  opts?: { maxRetriesPerRequest?: number | null },
) => import("ioredis").Redis;

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

const EMAIL_CHANNELS = new Set(["email", "gmail"]);

function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

async function resolveRecipientEmail(
  userId: string,
  data: { recipientId: string; recipientEmail?: string },
): Promise<string | null> {
  if (data.recipientEmail) return data.recipientEmail;
  if (looksLikeEmail(data.recipientId)) return data.recipientId;
  const person = await prisma.person.findFirst({
    where: { userId, id: data.recipientId },
    select: { email: true },
  });
  return person?.email ?? null;
}

function pickVariantBody(draft: {
  variants: Array<{ content: string; sequenceStep: number }>;
}): string {
  const sorted = [...draft.variants].sort((a, b) => a.sequenceStep - b.sequenceStep);
  return sorted[0]?.content ?? "";
}

new Worker(
  QUEUES.DRAFT_APPROVED,
  async (job) => {
    const data = DraftApprovedPayloadSchema.parse(job.data);
    const draft = await prisma.draft.findUnique({
      where: { id: data.draftId },
      include: { variants: true },
    });
    if (!draft) {
      throw new Error(`Draft not found: ${data.draftId}`);
    }

    const channel = data.channel.toLowerCase();

    if (EMAIL_CHANNELS.has(channel)) {
      const to = await resolveRecipientEmail(draft.userId, data);
      if (!to) {
        await prisma.outreachAttempt.create({
          data: {
            userId: draft.userId,
            channel: data.channel,
            status: "failed",
            payload: {
              recipientId: data.recipientId,
              draftId: data.draftId,
              reason: "missing_recipient_email",
            },
          },
        });
        throw new Error(
          "No recipient email: pass recipientEmail or recipientId as email, or Person.id with email set.",
        );
      }

      const conn = await prisma.emailProviderConnection.findUnique({
        where: { userId_provider: { userId: draft.userId, provider: "gmail" } },
      });
      if (!conn) {
        await prisma.outreachAttempt.create({
          data: {
            userId: draft.userId,
            channel: data.channel,
            status: "failed",
            payload: {
              recipientId: data.recipientId,
              draftId: data.draftId,
              reason: "gmail_not_connected",
            },
          },
        });
        throw new Error(
          `Gmail not connected for user ${draft.userId}. Visit GET /oauth/gmail/start?userId=...`,
        );
      }

      const bodyText = pickVariantBody(draft);
      const subject =
        data.subject ?? `[OSCP] Outreach — ${draft.planId.slice(0, 12)}`;

      try {
        const messageId = await sendGmailMessage({
          refreshToken: conn.refreshToken,
          to,
          subject,
          bodyText,
        });

        await prisma.outreachAttempt.create({
          data: {
            userId: draft.userId,
            channel: data.channel,
            status: "sent",
            payload: {
              recipientId: data.recipientId,
              recipientEmail: to,
              draftId: data.draftId,
              gmailMessageId: messageId,
              subject,
              fromAccount: conn.accountEmail,
            },
          },
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await prisma.outreachAttempt.create({
          data: {
            userId: draft.userId,
            channel: data.channel,
            status: "failed",
            payload: {
              recipientId: data.recipientId,
              draftId: data.draftId,
              error: msg,
            },
          },
        });
        throw e;
      }

      return;
    }

    await prisma.outreachAttempt.create({
      data: {
        userId: draft.userId,
        channel: data.channel,
        status: "dispatched",
        payload: {
          recipientId: data.recipientId,
          draftId: data.draftId,
          note: "non-email channel — no external send wired",
        },
      },
    });
  },
  { connection },
);

console.info("[dispatch-worker] subscribed:", QUEUES.DRAFT_APPROVED);
