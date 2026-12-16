import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { adminNodeEnrollmentSchema } from '@/lib/schemas/admin/nodes.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export default async (
  nodeUuid: string,
  remote: string | null,
  quickSetup = false,
): Promise<z.infer<typeof adminNodeEnrollmentSchema>> => {
  const { data } = await axiosInstance.post(`/api/admin/nodes/${nodeUuid}/enrollment`, {
    remote,
    quick_setup: quickSetup,
  }); // plugged.host
  return parseFromApi(adminNodeEnrollmentSchema, data);
};
