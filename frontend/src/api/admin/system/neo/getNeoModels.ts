// plugged.host: the models neo and rux run on, to pick one for tickets or for rux (Admin › Settings › AI)
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { adminNeoModelsSchema } from '@/lib/schemas/admin/neo.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export default async (): Promise<z.infer<typeof adminNeoModelsSchema>> => {
  const { data } = await axiosInstance.get('/api/admin/system/neo/models');
  return parseFromApi(adminNeoModelsSchema, data);
};
