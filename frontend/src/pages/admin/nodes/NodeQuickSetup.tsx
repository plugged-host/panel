// plugged.host: install and enroll Wings on a fresh game host.
import { Select, Text } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import getLocations from '@/api/admin/locations/getLocations.ts';
import createNodeAllocations from '@/api/admin/nodes/allocations/createNodeAllocations.ts';
import createNode from '@/api/admin/nodes/createNode.ts';
import createNodeEnrollment from '@/api/admin/nodes/createNodeEnrollment.ts';
import getNode from '@/api/admin/nodes/getNode.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import TextInput from '@/elements/input/TextInput.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import { handleRawCopyToClipboard } from '@/lib/clipboard/copy.ts';
import { DEFAULT_ALLOCATION_IP } from '@/lib/domain/allocation.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { nodeEmptyFormValues } from './nodeFormValues.tsx';

export default function NodeQuickSetup() {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [name, setName] = useState('');
  const [host, setHost] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [uuid, setUuid] = useState('');
  const [command, setCommand] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: [...queryKeys.admin.locations.all(), 'quickSetup'],
    queryFn: () => getLocations(1, '', 100),
  });
  const locations = data?.data.filter((l) => l.public) ?? [];
  const domain = host.trim().toLowerCase();
  const location =
    selected ??
    locations.find(
      (l) =>
        l.flag && [name.trim(), domain].some((v) => v.toLowerCase().match(/^[a-z]{2}(?=[0-9.-]|$)/)?.[0] === l.flag),
    )?.uuid ??
    locations[0]?.uuid;
  const valid = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) && domain.length <= 240;
  const panel = window.location.origin;
  const secure = /^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(panel);
  const { data: node } = useQuery({
    queryKey: queryKeys.admin.nodes.detail(uuid),
    queryFn: () => getNode(uuid),
    enabled: !!uuid && !!command,
    refetchInterval: (query) => (query.state.data?.deploymentEnabled ? false : 5000),
  });

  async function prepare() {
    if (!location || !valid || !secure || !name.trim() || busy) return;
    setBusy(true);
    try {
      const id =
        uuid ||
        (
          await createNode({
            ...nodeEmptyFormValues,
            name: name.trim(),
            locationUuid: location,
            url: `https://${domain}:8080/`,
            deploymentEnabled: false,
          })
        ).uuid;
      setUuid(id);
      setSelected(location);
      cache.invalidateQueries({ queryKey: queryKeys.admin.nodes.all() });
      await createNodeAllocations(id, {
        ip: DEFAULT_ALLOCATION_IP,
        ipAlias: domain,
        ports: Array.from({ length: 100 }, (_, i) => 25500 + i),
      });
      const { code } = await createNodeEnrollment(id, panel, true);
      if (!/^[a-zA-Z0-9]{32}$/.test(code)) throw new Error('Invalid enrollment code');
      setCommand(
        `script=$(curl -fsS '${panel}/api/remote/setup.sh') && echo '${code}' | bash -c "$script" -- '${panel}' '${domain}'`,
      );
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack>
      <Text size='sm' c='dimmed'>
        {t('pages.admin.nodes.pairing.quick.help', {})}
      </Text>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        <TextInput
          label={t('common.form.name', {})}
          required
          maxLength={255}
          disabled={busy || !!uuid}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <TextInput
          label={t('pages.admin.nodes.pairing.quick.domain', {})}
          placeholder='node.example.com'
          required
          disabled={busy || !!uuid}
          value={host}
          onChange={(e) => setHost(e.currentTarget.value)}
          error={host && !valid ? t('pages.admin.nodes.pairing.quick.invalid', {}) : undefined}
        />
      </div>
      <Select
        label={t('common.table.columns.location', {})}
        data={locations.map((l) => ({ value: l.uuid, label: l.name }))}
        value={location ?? null}
        allowDeselect={false}
        onChange={setSelected}
        disabled={busy || !!uuid}
      />
      {error ? (
        <Text c='red'>{httpErrorToHuman(error)}</Text>
      ) : (
        !isLoading && !location && <Text>{t('pages.admin.nodes.pairing.quick.empty', {})}</Text>
      )}
      {!secure && <Text c='red'>{t('pages.admin.nodes.pairing.quick.https', {})}</Text>}
      {node?.deploymentEnabled ? (
        <Button onClick={() => navigate(`/admin/nodes/${uuid}`)}>
          {t('pages.admin.nodes.pairing.quick.ready', {})}
        </Button>
      ) : (
        <>
          {command && (
            <>
              <Text size='sm'>{t('pages.admin.nodes.pairing.quick.run', {})}</Text>
              <TextInput readOnly value={command} onFocus={(e) => e.target.select()} />
              <Button onClick={() => handleRawCopyToClipboard(command, addToast)}>
                {t('pages.admin.nodes.pairing.quick.copy', {})}
              </Button>
            </>
          )}
          <Button
            loading={busy}
            disabled={!secure || !valid || !location || !name.trim()}
            variant={command ? 'light' : 'filled'}
            onClick={prepare}
          >
            {command
              ? t('pages.admin.nodes.pairing.quick.refresh', {})
              : t('pages.admin.nodes.pairing.quick.create', {})}
          </Button>
        </>
      )}
    </Stack>
  );
}
