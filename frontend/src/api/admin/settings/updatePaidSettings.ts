// plugged.host: Admin › Settings › Hosting › Paid Servers (docs/features/dedicated.md)
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { adminSettingsPaidSchema } from '@/lib/schemas/admin/settings.ts';
import { serializeForApi } from '@/lib/serialization/api-transform.ts';

export default async (data: z.infer<typeof adminSettingsPaidSchema>): Promise<void> => {
  await axiosInstance.put('/api/admin/settings', {
    paid: serializeForApi(adminSettingsPaidSchema, data),
  });
};
