import { z } from "zod";

/** Every guest-facing text is stored in both languages. */
const L = z.object({ en: z.string().min(1), hi: z.string().min(1) });
export type L = z.infer<typeof L>;
export type Lang = keyof L;

const person = z.object({ name: L.extend({ en: z.string().min(1).max(28), hi: z.string().min(1).max(28) }), parents: L });

export const eventKinds = ["mehendi", "haldi", "sangeet", "wedding", "reception", "other"] as const;

export const inviteSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  templateId: z.string(),
  bride: person,
  groom: person,
  blessings: L,
  city: L,
  /** ISO date-time of the main ceremony, with offset. */
  weddingDate: z.string().datetime({ offset: true }),
  events: z
    .array(
      z.object({
        id: z.string(),
        kind: z.enum(eventKinds),
        name: L,
        startsAt: z.string().datetime({ offset: true }),
        venue: L,
        mapsUrl: z.string().url().optional(),
      }),
    )
    .min(1)
    .max(12),
  contacts: z.array(z.object({ name: L, phone: z.string() })).max(4),
  withLove: L,
});

export type Invite = z.infer<typeof inviteSchema>;
export type InviteEvent = Invite["events"][number];
