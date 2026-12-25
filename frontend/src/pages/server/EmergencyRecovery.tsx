// plugged.host: recovery must work even when the daemon never connects.
import { Button, PasswordInput, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import { axiosInstance } from '@/api/axios.ts';
import Alert from '@/elements/feedback/Alert.tsx';
import { useServerCan } from '@/plugins/usePermissions.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

export default function EmergencyRecovery({ uuid }: { uuid: string }) {
  const allowed = useServerCan('backups.download');
  return allowed ? <MirrorAccess uuid={uuid} banner /> : null;
}

export function MirrorAccess({ uuid, banner = false }: { uuid: string; banner?: boolean }) {
  const { t } = useTranslations();
  const endpoint = `/api/client/servers/${uuid}/backups/recovery`;
  const [copy, setCopy] = useState<{ offline: boolean; synced: number; bytes: number | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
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
  }, [endpoint]);

  const [access, setAccess] = useState<{
    host: string;
    port: string;
    password: string;
    expires: number;
    fingerprint: string;
  } | null>(null);
  useEffect(() => {
    if (!access) return;
    const timer = setTimeout(() => setAccess(null), Math.max(0, access.expires * 1000 - Date.now()));
    return () => clearTimeout(timer);
  }, [access]);
  if (banner && !copy?.offline) return null;
  if (!copy) return <div className='theme-backups-status'>{t('pages.account.backups.waiting', {})}</div>;
  const download = async () => {
    setFailed(false);
    setBusy(true);
    try {
      const { data } = await axiosInstance.post(endpoint, { download: true });
      if (!data.available) throw new Error();
      setAccess(data);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Alert
      color={copy.offline ? 'yellow' : 'blue'}
      className='mt-2 mx-6'
      title={copy.offline ? t('elements.serverWebsocket.recovery.offline', {}) : 'SFTP'}
    >
      <div>
        {t('elements.serverWebsocket.recovery.sync', {})} {new Date(copy.synced * 1000).toLocaleString()}
        {copy.bytes != null && ` · ≈ ${Math.ceil(copy.bytes / 1048576).toLocaleString()} MiB`}
      </div>
      <Button mt='xs' loading={busy} onClick={download}>
        {t('pages.server.files.modal.sftpDetails.title', {})}
      </Button>
      {access && (
        <div className='grid gap-2 mt-2'>
          <div>
            {t('common.readOnly', {})} · {t('pages.account.apiKeys.table.columns.expires', {})}{' '}
            {new Date(access.expires * 1000).toLocaleString()}
          </div>
          <TextInput readOnly label={t('common.form.host', {})} value={access.host} />
          <TextInput readOnly label={t('common.form.port', {})} value={access.port} />
          <TextInput readOnly label={t('common.form.username', {})} value={uuid} />
          <PasswordInput readOnly label={t('common.form.password', {})} value={access.password} />
          <TextInput readOnly label='SSH · ED25519' value={access.fingerprint} />
        </div>
      )}
      {failed && <div role='alert'>{t('elements.serverWebsocket.recovery.failed', {})}</div>}
    </Alert>
  );
}
