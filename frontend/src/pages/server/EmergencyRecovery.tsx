// plugged.host: recovery must work even when the daemon never connects.
import { Button } from '@mantine/core';
import { useEffect, useState } from 'react';
import { axiosInstance } from '@/api/axios.ts';
import Alert from '@/elements/feedback/Alert.tsx';
import { useServerCan } from '@/plugins/usePermissions.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

export default function EmergencyRecovery({ uuid }: { uuid: string }) {
  const { t } = useTranslations();
  const allowed = useServerCan('backups.download');
  const endpoint = `/api/client/servers/${uuid}/backups/recovery`;
  const [copy, setCopy] = useState<{ synced: number; bytes: number | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    const check = async () => {
      if (document.hidden) return;
      try {
        const { data } = await axiosInstance.post(endpoint, { download: false }, { signal: controller.signal });
        if (!controller.signal.aborted) setCopy(data.available ? data : null);
      } catch {
        if (!controller.signal.aborted) setCopy(null);
      }
    };
    void check();
    const timer = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [allowed, endpoint]);

  if (!allowed || !copy) return null;
  const download = async () => {
    setFailed(false);
    setBusy(true);
    try {
      const { data } = await axiosInstance.post(endpoint, { download: true });
      if (!data.available) throw new Error();
      const form = document.createElement('form');
      form.action = data.url;
      form.method = 'POST';
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'ticket';
      input.value = data.ticket;
      form.append(input);
      document.body.append(form);
      form.submit();
      form.remove();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Alert color='yellow' className='mt-2 mx-6' title={t('elements.serverWebsocket.recovery.offline', {})}>
      <div>
        {t('elements.serverWebsocket.recovery.sync', {})} {new Date(copy.synced * 1000).toLocaleString()}
        {copy.bytes != null && ` · ≈ ${Math.ceil(copy.bytes / 1048576).toLocaleString()} MiB`}
      </div>
      <Button mt='xs' loading={busy} onClick={download}>
        {t('elements.serverWebsocket.recovery.download', {})} (ZIP)
      </Button>
      {failed && <div role='alert'>{t('elements.serverWebsocket.recovery.failed', {})}</div>}
    </Alert>
  );
}
