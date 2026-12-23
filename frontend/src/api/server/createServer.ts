// plugged.host: a player creating a server (supports immediate Core/Atlas or 202 pending Edge provision)
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { serverCreateSchema } from '@/lib/schemas/server/create.ts';
import { serverSchema } from '@/lib/schemas/server/server.ts';
import { parseFromApi, serializeForApi } from '@/lib/serialization/api-transform.ts';

export type CreateServerResult =
  | { kind: 'created'; server: z.infer<typeof serverSchema> }
  | { kind: 'pending'; pendingUuid: string; jobUuid: string; step: string };

export default async (request: z.infer<typeof serverCreateSchema>): Promise<CreateServerResult> => {
  const response = await axiosInstance.post('/api/client/servers', serializeForApi(serverCreateSchema, request), {
    timeout: 135000,
  });
  if (response.status === 202 || response.data.pending_uuid) {
    return {
      kind: 'pending',
      pendingUuid: response.data.pending_uuid,
      jobUuid: response.data.job_uuid,
      step: response.data.step ?? 'queued',
    };
  }
  return { kind: 'created', server: parseFromApi(serverSchema, response.data.server) };
};

export interface PendingEdgeStatus {
  pendingUuid: string;
  state: string;
  step: string;
  message: string;
  serverUuid: string | null;
  error: string | null;
}

export async function getPendingEdgeCreate(pendingUuid: string): Promise<PendingEdgeStatus> {
  const { data } = await axiosInstance.get(`/api/client/servers/pending/${pendingUuid}`, { timeout: 10000 });
  return {
    pendingUuid: data.pending_uuid,
    state: data.state,
    step: data.step,
    message: data.message,
    serverUuid: data.server_uuid ?? null,
    error: data.error ?? null,
  };
}
