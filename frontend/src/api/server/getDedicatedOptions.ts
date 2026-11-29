// plugged.host: what the Paid page builds paid servers from: the per-unit prices, the locations and the account's paid servers (docs/features/dedicated.md)
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { serverCreateDedicatedOptionsSchema } from '@/lib/schemas/server/create.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export default async (): Promise<z.infer<typeof serverCreateDedicatedOptionsSchema>> => {
  const { data } = await axiosInstance.get('/api/client/servers/create/dedicated');
  return parseFromApi(serverCreateDedicatedOptionsSchema, data);
};
