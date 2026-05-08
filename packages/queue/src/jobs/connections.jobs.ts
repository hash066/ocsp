import { z } from "zod";

export const ConnectionsImportPayloadSchema = z.object({
  userId: z.string(),
  people: z.array(
    z.object({
      name: z.string(),
      email: z.string().optional(),
      linkedInUrl: z.string().optional(),
      headline: z.string().optional(),
      company: z.string().optional(),
      position: z.string().optional(),
      connectedOn: z.string().optional(),
      source: z.string().optional(),
    }),
  ),
});

export type ConnectionsImportPayload = z.infer<typeof ConnectionsImportPayloadSchema>;
