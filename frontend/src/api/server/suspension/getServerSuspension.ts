// plugged.host: why the anti-alt review suspended the owner's account (docs/features/suspension.md)
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { serverAltSuspensionSchema } from '@/lib/schemas/server/server.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

const responseSchema = z.object({
  alt: serverAltSuspensionSchema.nullable(),
});

export default async (uuid: string): Promise<z.infer<typeof responseSchema>> => {
  const { data } = await axiosInstance.get(`/api/client/servers/${uuid}/suspension`);
  return parseFromApi(responseSchema, data);
};
