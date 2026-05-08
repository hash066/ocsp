import { z } from "zod";

export const NotificationSendPayloadSchema = z.object({
  userId: z.string(),
  type: z.string(),
  payload: z.record(z.unknown()).optional(),
});

export type NotificationSendPayload = z.infer<typeof NotificationSendPayloadSchema>;
