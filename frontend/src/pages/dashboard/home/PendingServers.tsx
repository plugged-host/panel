// plugged.host: show the owner's durable requests before a server has an allocation.
import { Loader } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { axiosInstance } from '@/api/axios.ts';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

interface Request {
  uuid: string;
  name: string;
  location: string;
  state: 'waiting' | 'creating' | 'failed';
  error: string | null;
}

export function usePendingServers(refresh: () => void, search = '') {
  const { user } = useAuth();
  const previous = useRef<Request[]>([]);
  const { data } = useQuery({
    queryKey: ['pendingServers', user?.uuid],
    enabled: !!user,
    queryFn: async ({ signal }) =>
      (await axiosInstance.get<Request[]>('/api/client/servers/pending', { signal, timeout: 10000 })).data,
    refetchInterval: (query) => (query.state.data?.some((row) => row.state !== 'failed') ? 3000 : 30000),
    gcTime: 0,
  });
  useEffect(() => {
    if (!data) return;
    const finished = previous.current.some(
      (row) => row.state !== 'failed' && !data.some((next) => next.uuid === row.uuid),
    );
    previous.current = data;
    if (finished) refresh();
  }, [data, refresh]);
  return data?.filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
}

export default function PendingServers({ requests }: { requests: Request[] }) {
  const { t } = useTranslations();
  if (!requests.length) return null;
  return (
    <div className='theme-server-grid' aria-live='polite'>
      {requests.map((row) => (
        <div key={row.uuid} className='theme-server-card'>
          <div className='theme-server'>
            <span className='theme-server-status-bar' data-color={row.state === 'failed' ? 'red' : 'blue'} />
            <div className='theme-server-head'>
              {row.state !== 'failed' && <Loader size='sm' />}
              <div className='theme-server-title'>
                <h2 className='theme-server-name'>{row.name}</h2>
                <p className='theme-server-state'>
                  {row.location} ·{' '}
                  {row.state === 'failed'
                    ? row.error
                    : row.state === 'waiting'
                      ? t('pages.account.home.waitingEdge', {})
                      : t('pages.account.home.creatingEdge', {})}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
