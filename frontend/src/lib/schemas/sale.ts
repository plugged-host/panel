// plugged.host: a running sale as players see it, flat or sliding (shared/src/economy.rs ApiDiscount,
// docs/features/economy.md#sales)
import { z } from 'zod';

export const saleLookSchema = z.enum(['plain', 'holiday']);
export const saleCoversSchema = z.enum(['store', 'memberships', 'both']);

export const saleSchema = z.object({
  // percent off today (the UTC day)
  percent: z.number(),
  name: z.string().nullable(),
  ends: z.coerce.date().nullable(),
  // percent off from 00:00 UTC tomorrow; 0: today is the last day
  tomorrow: z.number().default(0),
  // the UTC day `percent` is for, YYYY-MM-DD
  today: z.string().default(''),
  // a sliding sale's peak day (YYYY-MM-DD) and its percent; null: the same percent every day
  peak: z.string().nullable().default(null),
  peakPercent: z.number().default(0),
  // a sliding sale's days with more than 0 % off, oldest first
  days: z.array(z.object({ day: z.string(), percent: z.number() })).default([]),
  look: saleLookSchema.default('plain'),
  covers: saleCoversSchema.default('store'),
});

export type Sale = z.infer<typeof saleSchema>;
