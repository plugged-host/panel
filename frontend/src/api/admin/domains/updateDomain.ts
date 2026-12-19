// plugged.host: update a domain's optional per-domain Cloudflare API token or subdomain opt-in.
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { adminDomainSchema } from '@/lib/schemas/admin/domains.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export default async (
  uuid: string,
  payload: { cloudflare_token?: string | null; allow_subdomains?: boolean },
): Promise<z.infer<typeof adminDomainSchema>> => {
  const { data } = await axiosInstance.patch(`/api/admin/domains/${uuid}`, payload);
  return parseFromApi(adminDomainSchema, data.domain);
};
