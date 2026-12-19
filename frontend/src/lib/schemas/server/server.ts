import { z } from 'zod';
import { adminServerFeatureLimitsSchema } from '@/lib/schemas/admin/servers.ts';
import { serverAllocationSchema } from '@/lib/schemas/server/allocations.ts';
import { serverLimboStateSchema } from '@/lib/schemas/server/limbo.ts'; // plugged.host
import { serverTrashSettingsSchema } from '@/lib/schemas/server/settings.ts';
import { eggConfigurationRouteItemSchema } from '../generic.ts';

export const serverStatus = z.enum(['installing', 'install_failed', 'restoring_backup', 'backup_restore_failed']);

// plugged.host: why and until when a server is suspended (shared/src/models/server/suspension.rs)
export const serverSuspensionKind = z.enum(['manual', 'abuse', 'noprofit', 'unpaid', 'alt']);

// plugged.host: why the central anti-alt review suspended the owner's account (shared/src/anti_alt.rs);
// only kinds of signal, never another account, an address, a browser or a score
export const serverAltGround = z.enum(['network', 'browser', 'discord', 'payment', 'ssh_key', 'handover']);

export const serverAltSuspensionSchema = z.object({
  at: z.coerce.date().nullable(),
  automatic: z.boolean(),
  // unknown kinds are left out where they are shown
  grounds: z.array(z.string()),
});

export const serverSuspensionSchema = z.object({
  kind: serverSuspensionKind,
  reason: z.string().nullable(),
  suspended: z.coerce.date().nullable(),
  deleteAt: z.coerce.date().nullable(),
  helpUrl: z.string().nullable().default(null),
});

export const serverAutostartBehavior = z.enum(['always', 'unless_stopped', 'never']);

export const serverPowerState = z.enum(['offline', 'starting', 'stopping', 'running']);

export const serverPowerAction = z.enum(['start', 'stop', 'restart', 'kill']);

export const serverBackupStatus = z.enum(['starting', 'finished', 'failed']);

export const serverLimitsSchema = z.object({
  cpu: z.number().min(0),
  burstCpu: z.number().min(0).default(0), // plugged.host: the owner's burst cores above cpu
  memory: z.number().min(0),
  swap: z.number().min(-1),
  disk: z.number().min(0),
  bandwidth: z.object({ upload: z.number().min(0), download: z.number().min(0) }).default({ upload: 0, download: 0 }),
});

export const serverEggSchema = z.looseObject({
  uuid: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  startupCommands: z.record(z.string(), z.string()),
  separatePort: z.boolean(),
  features: z.array(z.string()),
  dockerImages: z.record(z.string(), z.string()),
  // plugged.host: the Minecraft it runs, which decides its game pages (docs/features/minecraft.md#which-servers)
  minecraft: z.enum(['java', 'proxy', 'bedrock']).nullable().default(null),
  created: z.coerce.date(),
});

export const serverEggConfigurationSchema = z.looseObject({
  allocationSelfAssignEnabled: z.boolean(),
  allocationSelfAssignRequirePrimary: z.boolean(),
  startupAllowCustomCommand: z.boolean(),
  firewallEnabled: z.boolean(),
  privateNetworkEnabled: z.boolean(),
  routeOrder: z.array(eggConfigurationRouteItemSchema).nullable(),
});

export const serverSchema = z.looseObject({
  uuid: z.string(),
  uuidShort: z.string(),
  allocation: z.lazy(() => serverAllocationSchema).nullable(),
  egg: z.lazy(() => serverEggSchema),
  eggConfiguration: z.lazy(() => serverEggConfigurationSchema).nullable(),
  status: serverStatus.nullable(),
  installingSince: z.coerce.date().nullable().default(null), // plugged.host
  isSuspended: z.boolean(),
  suspension: serverSuspensionSchema.nullable(), // plugged.host
  limboState: serverLimboStateSchema.nullable().default(null), // plugged.host
  isDedicated: z.boolean().default(false), // plugged.host: a paid server on a dedicated plan
  platform: z.enum(['core', 'edge', 'atlas']).default('core'), // plugged.host: Core, Edge, or Atlas
  isOwner: z.boolean(),
  isTransferring: z.boolean(),
  permissions: z.array(z.string()),
  ignoredFiles: z.array(z.string()),
  locationUuid: z.string(),
  locationName: z.string(),
  locationFlag: z.string().nullable(),
  nodeUuid: z.string(),
  nodeName: z.string(),
  nodeMaintenanceEnabled: z.boolean(),
  sftpHost: z.string(),
  sftpPort: z.number().int().min(1).max(65535),
  name: z.string(),
  description: z.string().nullable(),
  icon: z.string().nullable().default(null), // plugged.host: its own icon
  eggIcon: z.string().nullable().default(null), // plugged.host: its game's, shown without one
  cardColor: z.string().nullable().default(null), // plugged.host: its card's colour (docs/features/server-upgrades.md)
  limits: z.lazy(() => serverLimitsSchema),
  featureLimits: z.lazy(() => adminServerFeatureLimitsSchema),
  startup: z.string(),
  image: z.string(),
  autoKill: z.object({
    enabled: z.boolean(),
    seconds: z.number().int().nonnegative(),
  }),
  autoStartBehavior: z.lazy(() => serverAutostartBehavior),
  timezone: z.string().nullable(),
  trash: z.object({
    retention: z.number().int().nonnegative().nullable(),
    usageThreshold: z.number().int().nonnegative().nullable(),
    custom: z.boolean(),
    defaults: serverTrashSettingsSchema,
  }),
  created: z.coerce.date(),
});

export const serverImagePullProgressSchema = z.object({
  status: z.enum(['pulling', 'extracting']),
  bytes_processed: z.number(),
  bytes_total: z.number(),
});

export const serverInstallProgressSchema = z.object({
  progress: z.number(),
  total: z.number(),
  label: z.string().nullish(),
});

export const serverResourceUsageSchema = z.object({
  memoryBytes: z.number(),
  memoryLimitBytes: z.number(),
  diskBytes: z.number(),
  state: z.lazy(() => serverPowerState),
  network: z.object({
    rxBytes: z.number(),
    rxPackets: z.number(),
    txBytes: z.number(),
    txPackets: z.number(),
  }),
  cpuAbsolute: z.number(),
  cpuLimitAbsolute: z.number(),
  uptime: z.number(),
});
