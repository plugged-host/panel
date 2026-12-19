import { z } from 'zod';

// plugged.host: noprofit.space accounts (backend shared/src/noprofit.rs).

export const noprofitPlanSchema = z.object({
  cpu: z.number(),
  memory: z.number(),
  disk: z.number(),
});

export const noprofitDiscordSchema = z.object({
  id: z.string(),
  username: z.string().nullable(),
  avatar: z.string().nullable(),
});

export const noprofitAccountSchema = z.object({
  accountId: z.number(),
  region: z.string().default('global'),
  username: z.string(),
  ultra: z.boolean().default(false),
  isAdmin: z.boolean(),
  credits: z.number(),
  // plugged.host: real money on the account, in euro cents
  funds: z.number().default(0),
  plan: noprofitPlanSchema.nullable().catch(null),
  discord: noprofitDiscordSchema.nullable().catch(null),
  synced: z.string(),
});

export const noprofitAccountResponseSchema = z.object({
  accountsUrl: z.string().nullable(),
  account: noprofitAccountSchema.nullable(),
});
