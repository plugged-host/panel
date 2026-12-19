// plugged.host: Admin API helpers for Edge (DSS) and Atlas (per-server sandboxes & volumes)
import { axiosInstance } from '@/api/axios.ts';

export interface EdgeProvisionJob {
  uuid: string;
  locationUuid: string;
  nodeUuid: string | null;
  state: string;
  step: string;
  error: string | null;
  attempts: number;
  created: string;
  updated: string;
}

export interface EdgeNodeRow {
  uuid: string;
  name: string;
  location: { uuid: string; name: string; flag: string | null };
  memory: number;
  disk: number;
  deploymentEnabled: boolean;
  deploymentPaused: boolean;
  deploymentPausedReason: string | null;
  provisionState: string | null;
  provisionError: string | null;
  pausePercentOverride: number | null;
  providerRef: Record<string, unknown> | null;
  emptySince: string | null;
}

export interface EdgeOverview {
  configured: boolean;
  pausePercent: number;
  idleReapMinutes: number;
  maxNodesPerLocation: number;
  lastSyncedAt: string | null;
  nodes: EdgeNodeRow[];
  jobs: EdgeProvisionJob[];
}

export interface AtlasSandboxRow {
  serverUuid: string;
  serverName: string | null;
  ownerUsername: string | null;
  region: string;
  sandboxId: string | null;
  volumeId: string;
  volumeName: string;
  state: string;
  startedAt: string | null;
  expiresAt: string | null;
  tunnelEndpoints: { internal_port: number; host: string; port: number }[];
  maxPorts: number;
  lastError: string | null;
  updated: string;
}

export interface AtlasOverview {
  configured: boolean;
  gatewayHealthy: boolean;
  maxPorts: number;
  maxSessionMinutes: number;
  lastSyncedAt: string | null;
  sandboxes: AtlasSandboxRow[];
}

export async function getEdgeOverview(): Promise<EdgeOverview> {
  const { data } = await axiosInstance.get('/api/admin/platforms/edge/overview');
  return {
    configured: data.configured,
    pausePercent: data.pause_percent,
    idleReapMinutes: data.idle_reap_minutes,
    maxNodesPerLocation: data.max_nodes_per_location,
    lastSyncedAt: data.last_synced_at ?? null,
    nodes: (data.nodes ?? []).map((n: Record<string, unknown>) => ({
      uuid: String(n.uuid),
      name: String(n.name),
      location: n.location as EdgeNodeRow['location'],
      memory: Number(n.memory ?? 0),
      disk: Number(n.disk ?? 0),
      deploymentEnabled: Boolean(n.deployment_enabled),
      deploymentPaused: Boolean(n.deployment_paused),
      deploymentPausedReason: (n.deployment_paused_reason as string | null) ?? null,
      provisionState: (n.provision_state as string | null) ?? null,
      provisionError: (n.provision_error as string | null) ?? null,
      pausePercentOverride: (n.pause_percent_override as number | null) ?? null,
      providerRef: (n.provider_ref as Record<string, unknown> | null) ?? null,
      emptySince: (n.empty_since as string | null) ?? null,
    })),
    jobs: (data.jobs ?? []).map((j: Record<string, unknown>) => ({
      uuid: String(j.uuid),
      locationUuid: String(j.location_uuid),
      nodeUuid: (j.node_uuid as string | null) ?? null,
      state: String(j.state),
      step: String(j.step),
      error: (j.error as string | null) ?? null,
      attempts: Number(j.attempts ?? 0),
      created: String(j.created),
      updated: String(j.updated),
    })),
  };
}

export async function syncEdgeRegions(): Promise<{ synced: number; regions: string[] }> {
  const { data } = await axiosInstance.post('/api/admin/platforms/edge/sync');
  return data.result;
}

export async function destroyEdgeNode(nodeUuid: string): Promise<void> {
  await axiosInstance.post(`/api/admin/platforms/edge/nodes/${nodeUuid}/destroy`);
}

export async function getAtlasOverview(): Promise<AtlasOverview> {
  const { data } = await axiosInstance.get('/api/admin/platforms/atlas/overview');
  return {
    configured: data.configured,
    gatewayHealthy: data.gateway_healthy,
    maxPorts: data.max_ports,
    maxSessionMinutes: data.max_session_minutes,
    lastSyncedAt: data.last_synced_at ?? null,
    sandboxes: (data.sandboxes ?? []).map((s: Record<string, unknown>) => ({
      serverUuid: String(s.server_uuid),
      serverName: (s.server_name as string | null) ?? null,
      ownerUsername: (s.owner_username as string | null) ?? null,
      region: String(s.region),
      sandboxId: (s.sandbox_id as string | null) ?? null,
      volumeId: String(s.volume_id),
      volumeName: String(s.volume_name),
      state: String(s.state),
      startedAt: (s.started_at as string | null) ?? null,
      expiresAt: (s.expires_at as string | null) ?? null,
      tunnelEndpoints: (s.tunnel_endpoints as AtlasSandboxRow['tunnelEndpoints']) ?? [],
      maxPorts: Number(s.max_ports ?? 3),
      lastError: (s.last_error as string | null) ?? null,
      updated: String(s.updated),
    })),
  };
}

export async function syncAtlasRegions(): Promise<{ synced: number; regions: string[] }> {
  const { data } = await axiosInstance.post('/api/admin/platforms/atlas/sync');
  return data.result;
}

export async function stopAtlasSandbox(serverUuid: string): Promise<void> {
  await axiosInstance.post(`/api/admin/platforms/atlas/sandboxes/${serverUuid}/stop`);
}
