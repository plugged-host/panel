// plugged.host: a shared request history in the server overview and the owner's Access page.
import { Button, Group, Stack, Text, Textarea } from '@mantine/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { axiosInstance, httpErrorToHuman } from '@/api/axios.ts';
import TitleCard from '@/elements/data-display/TitleCard.tsx';
import { useAdminCan } from '@/plugins/usePermissions.ts'; // plugged.host
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

type Entry = {
  uuid: string;
  staff: string;
  reason: string;
  status: 'pending' | 'approved' | 'denied' | 'revoked' | 'expired';
  expires: number;
};
export default function StaffAccess({
  server,
  owner,
  admin = false,
  suspended = false,
  banner,
}: {
  server: string;
  owner?: string;
  admin?: boolean;
  suspended?: boolean;
  banner?: string;
}) {
  const { t } = useTranslations();
  const { user } = useAuth();
  const [reason, setReason] = useState('');
  const client = useQueryClient();
  const queryKey = ['staff-access', server, user?.uuid];
  const send = async ({ action, request }: { action: string; request?: string }) =>
    (
      await axiosInstance.post<{ requests: Entry[] }>('/api/client/servers/staff-access', {
        server,
        action,
        request,
        reason: action === 'request' ? reason.trim() : undefined,
      })
    ).data.requests;
  const canRequest = useAdminCan('servers.request-access');
  const hidden = admin && (owner === user?.uuid || !canRequest);
  const history = useQuery({
    queryKey,
    queryFn: () => send({ action: 'list' }),
    enabled: !hidden,
    refetchInterval: 30000,
  });
  const change = useMutation({
    mutationFn: send,
    onSuccess: async (rows) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, rows);
      setReason('');
    },
  });
  if (hidden) return null;
  const rows = history.data ?? [];
  if (banner) {
    const live = rows.filter(
      (row) => row.expires > Date.now() && (row.status === 'approved' || row.status === 'pending'),
    );
    if (!live.length) return null;
    return (
      <Link className='staff-notice' to={banner}>
        {t('pages.server.staff.title', {})} ·{' '}
        {live.map((row) => `${row.staff} (${t(`pages.server.staff.${row.status}`, {})})`).join(', ')}
      </Link>
    );
  }
  const error = change.error ?? history.error;
  return (
    <TitleCard title={t('pages.server.staff.title', {})}>
      <Stack gap='sm'>
        {error && <Text c='red'>{httpErrorToHuman(error)}</Text>}
        {history.isLoading && <Text>…</Text>}
        {admin &&
          !suspended &&
          history.isSuccess &&
          !rows.some((row) => ['approved', 'pending'].includes(row.status)) && (
            <>
              <Textarea
                label={t('pages.server.staff.reason', {})}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.currentTarget.value)}
              />
              <Button
                disabled={!reason.trim()}
                loading={change.isPending}
                onClick={() => change.mutate({ action: 'request' })}
              >
                {t('pages.server.staff.request', {})}
              </Button>
            </>
          )}
        {!admin && <Text size='sm'>{t('pages.server.staff.help', {})}</Text>}
        {rows.map((row) => (
          <Stack key={row.uuid} gap={4}>
            <Text fw={600}>
              {row.staff} · {t(`pages.server.staff.${row.status}`, {})}
            </Text>
            <Text size='sm' className='break-words'>
              {row.reason}
            </Text>
            {['pending', 'approved'].includes(row.status) && (
              <Text size='xs'>
                {t('pages.server.staff.until', {})} {new Date(row.expires).toLocaleString()}
              </Text>
            )}
            {!admin && (
              <Group gap='xs'>
                {(row.status === 'pending'
                  ? (['approve', 'deny'] as const)
                  : row.status === 'approved'
                    ? (['extend', 'revoke'] as const)
                    : []
                ).map((action) => (
                  <Button
                    key={action}
                    size='xs'
                    color={action === 'deny' || action === 'revoke' ? 'red' : 'blue'}
                    disabled={change.isPending}
                    onClick={() => change.mutate({ action, request: row.uuid })}
                  >
                    {t(`pages.server.staff.${action}`, {})}
                  </Button>
                ))}
              </Group>
            )}
          </Stack>
        ))}
      </Stack>
    </TitleCard>
  );
}
