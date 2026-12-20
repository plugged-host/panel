// plugged.host: what the create page offers (shared/src/server_creation.rs, docs/features/create-server.md)
import { z } from 'zod';
import { paidServerSchema } from '@/lib/schemas/server/billing.ts'; // plugged.host
import { accountStandingSchema } from '@/lib/schemas/standing.ts';

const resourcesSchema = z.object({
  cpu: z.number(),
  memory: z.number(),
  disk: z.number(),
});

// plugged.host: shared/src/anti_alt.rs DiscordGate
export const serverCreateDiscordGateSchema = z.object({
  reason: z.enum(['discord_missing', 'discord_too_new', 'discord_shared', 'other']).catch('other'),
  readyAt: z.coerce.date().nullable().catch(null),
  minAgeDays: z.number().nullable().catch(null),
  linkUrl: z.string().nullable().catch(null),
});

export const serverCreateAllowanceSchema = z.object({
  source: z.enum(['plan', 'settings']),
  hasPlan: z.boolean(),
  limit: resourcesSchema,
  used: resourcesSchema,
  // the account's other noprofit.space services' part of the pool (already in limit and used)
  elsewhere: resourcesSchema,
  servers: z.number(),
  maxServers: z.number(),
});

export const serverCreateGameSchema = z.object({
  eggUuid: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  icon: z.string().nullable(),
  eula: z.boolean(),
  setup: z.boolean(),
  supportsUdp: z.boolean().default(false),
  variants: z.array(z.object({ value: z.string(), label: z.string() })),
});

export const serverCreateLocationSchema = z.object({
  uuid: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  flag: z.string().nullable(),
  tier: z.string().nullable(),
  platform: z.enum(['core', 'edge', 'atlas']).default('core'),
  capabilities: z
    .object({
      supportsUdp: z.boolean().default(true),
      maxPorts: z.number().nullable().default(null),
      requiresSubdomain: z.boolean().default(false),
      alwaysOn: z.boolean().default(true),
      autoProvision: z.boolean().default(false),
      firstSubdomainFree: z.boolean().default(false),
    })
    .default({
      supportsUdp: true,
      maxPorts: null,
      requiresSubdomain: false,
      alwaysOn: true,
      autoProvision: false,
      firstSubdomainFree: false,
    }),
  onDemand: z.boolean().default(false),
  unlocked: z.boolean(),
  available: z.boolean(),
  full: z.boolean(),
  latency: z.number().nullable(),
  // plugged.host: the nodes' addresses the browser times for the visitor's own ping (lib/locationPing.ts)
  probes: z.array(z.string()).default([]),
});

export const serverCreatePlanSchema = z.object({
  uuid: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  cpu: z.number(),
  memory: z.number(),
  disk: z.number(),
  available: z.boolean(),
});

// plugged.host: paid servers built by the player (docs/features/dedicated.md). One resource's price:
// ten-thousandths of a euro per unit, sizes from min to max in steps (src/lib/paidPricing.ts)
const unitPriceSchema = z.object({
  price: z.number(),
  min: z.number(),
  step: z.number(),
  max: z.number(),
  extra: z.number(),
  free: z.number(),
});

// what one dedicated node of a location still has (MiB; disk null: no limit)
const dedicatedRoomSchema = z.object({
  threads: z.number(),
  memory: z.number(),
  disk: z.number().nullable(),
});

export const serverCreateDedicatedLocationSchema = z.object({
  uuid: z.string(),
  name: z.string(),
  flag: z.string().nullable(),
  rooms: z.array(dedicatedRoomSchema),
  // plugged.host: the dedicated nodes' addresses the browser times for the visitor's own ping (lib/locationPing.ts)
  probes: z.array(z.string()).default([]),
});

// the per-unit prices (null while paid servers are not on sale), where they can go, whether they are
// ordered here and paid with noprofit.space Funds, and the account's own paid servers with their months
export const serverCreateDedicatedOptionsSchema = z.object({
  pricing: z.object({ cpu: unitPriceSchema, memory: unitPriceSchema, disk: unitPriceSchema }).nullable(),
  locations: z.array(serverCreateDedicatedLocationSchema).default([]),
  selfService: z.boolean().default(false),
  servers: z.array(paidServerSchema).default([]),
});

// a paid server ordered here (memory and disk in MiB, whole GB): its first month comes from the
// account's noprofit.space Funds, priced by the panel
export const serverCreateDedicatedOrderSchema = z.object({
  cpuThreads: z.number().int().min(1),
  memory: z.number().int().min(1024),
  disk: z.number().int().min(1024),
  locationUuid: z.string(),
  name: z.string().trim().min(1).max(191),
  eggUuid: z.string(),
  variant: z.string().nullable(),
  eula: z.boolean(),
});

export const serverCreateOptionsSchema = z.object({
  enabled: z.boolean(),
  allowance: serverCreateAllowanceSchema,
  games: z.array(serverCreateGameSchema),
  locations: z.array(serverCreateLocationSchema),
  plans: z.array(serverCreatePlanSchema),
  dedicatedOffered: z.boolean().default(false), // plugged.host: the paid plans have their own page
  // the account's standing when it keeps the player from creating (docs/features/standing.md)
  standing: accountStandingSchema.nullable().catch(null),
  // the central service's Discord gate when it keeps the player from a free server (docs/features/anti-alt.md)
  discordGate: serverCreateDiscordGateSchema.nullable().catch(null),
  atlasEnabled: z.boolean().default(false),
  atlasDomains: z.array(z.object({ uuid: z.string(), name: z.string() })).default([]),
});

// A plan, or the player's own CPU, memory and disk (a plan only fills them in on the page).
export const serverCreateSchema = z.object({
  name: z.string().trim().min(1).max(191),
  eggUuid: z.string(),
  locationUuid: z.string(),
  planUuid: z.string().nullable(),
  cpu: z.number().int().min(1),
  memory: z.number().int().min(1),
  disk: z.number().int().min(1),
  variant: z.string().nullable(),
  eula: z.boolean(),
  subdomain: z.string().nullable().optional(),
  subdomainDomainUuid: z.string().nullable().optional(),
});

export type ServerCreateSize = { cpu: number; memory: number; disk: number };
