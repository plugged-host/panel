// plugged.host: a server's place in the start queue (shared/src/start_queue.rs)
import { z } from 'zod';

export const serverStartQueueSchema = z.object({
  status: z.enum(['waiting', 'released', 'left', 'none']),
  action: z.enum(['start', 'restart']),
  position: z.number(),
  waited: z.number(),
  remaining: z.number(),
  maxWait: z.number(),
  priority: z.number(),
  memoryPercent: z.number().nullable(),
  cpuPercent: z.number().nullable(),
  line: z.number(),
  reason: z.enum(['memory', 'cpu']).nullable(),
  membershipOffer: z.boolean(),
  plusCost: z.number(),
  passMinutes: z.number(),
  // plugged.host: the owner's central plan and what the next one would gain (docs/features/central-plans.md)
  centralPlan: z.string().nullable().default(null),
  planOffer: z.object({ name: z.string(), places: z.number() }).nullable().default(null),
  moveNode: z.string().nullable(),
  moveTooBig: z.boolean(),
});
