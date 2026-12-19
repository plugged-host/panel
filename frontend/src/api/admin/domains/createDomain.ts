// plugged.host: add a domain with optional per-domain Cloudflare API token and subdomain toggle.
import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import { adminDomainSchema } from '@/lib/schemas/admin/domains.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export default async (
  name: string,
  cloudflareToken?: string,
  allowSubdomains = true,
): Promise<z.infer<typeof adminDomainSchema>> => {
  const { data } = await axiosInstance.post('/api/admin/domains', {
    name,
    ...(cloudflareToken?.trim() ? { cloudflare_token: cloudflareToken.trim() } : {}),
    allow_subdomains: allowSubdomains,
  });
  return parseFromApi(adminDomainSchema, data.domain);
};
