// plugged.host: Admin › Settings › Hosting › Atlas (per-server sandbox + volume settings)
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { MultiSelect, NumberInput, PasswordInput, Switch, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import getDomains from '@/api/admin/domains/getDomains.ts';
import { syncAtlasRegions } from '@/api/admin/platforms.ts';
import { axiosInstance, httpErrorToHuman } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import AdminSubContentContainer from '@/elements/containers/AdminSubContentContainer.tsx';
import Group from '@/elements/layout/Group.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import Text from '@/elements/typography/Text.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';

interface AtlasFormState {
  enabled: boolean;
  token_id: string;
  token_secret: string;
  gateway_url: string;
  gateway_public_url: string;
  gateway_shared_secret: string;
  max_ports: number;
  max_session_minutes: number;
  require_subdomain: boolean;
  first_subdomain_free: boolean;
  subdomain_domain_uuids: string[];
  default_tier: string;
  last_synced_at: string | null;
}

const defaults: AtlasFormState = {
  enabled: false,
  token_id: '',
  token_secret: '',
  gateway_url: 'http://127.0.0.1:8785',
  gateway_public_url: '',
  gateway_shared_secret: '',
  max_ports: 3,
  max_session_minutes: 1430,
  require_subdomain: true,
  first_subdomain_free: true,
  subdomain_domain_uuids: [],
  default_tier: '',
  last_synced_at: null,
};

export default function AtlasContainer() {
  const { addToast } = useToast();
  const [form, setForm] = useState<AtlasFormState>(defaults);
  const [domains, setDomains] = useState<{ value: string; label: string }[]>([]);
  const [tokenIdSaved, setTokenIdSaved] = useState(false);
  const [tokenSecretSaved, setTokenSecretSaved] = useState(false);
  const [gatewaySecretSaved, setGatewaySecretSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    axiosInstance
      .get('/api/admin/settings')
      .then(({ data }) => {
        const atlas = data?.settings?.atlas as Record<string, unknown> | undefined;
        if (!atlas) return;
        setTokenIdSaved(Boolean(atlas.token_id));
        setTokenSecretSaved(Boolean(atlas.token_secret));
        setGatewaySecretSaved(Boolean(atlas.gateway_shared_secret));
        setForm({
          enabled: Boolean(atlas.enabled),
          token_id: '',
          token_secret: '',
          gateway_url: String(atlas.gateway_url ?? 'http://127.0.0.1:8785'),
          gateway_public_url: String(atlas.gateway_public_url ?? ''),
          gateway_shared_secret: '',
          max_ports: Number(atlas.max_ports ?? 3),
          max_session_minutes: Number(atlas.max_session_minutes ?? 1430),
          require_subdomain: atlas.require_subdomain !== false,
          first_subdomain_free: atlas.first_subdomain_free !== false,
          subdomain_domain_uuids: Array.isArray(atlas.subdomain_domain_uuids)
            ? atlas.subdomain_domain_uuids.map(String)
            : [],
          default_tier: String(atlas.default_tier ?? ''),
          last_synced_at: (atlas.last_synced_at as string | null) ?? null,
        });
      })
      .catch((err) => {
        addToast(httpErrorToHuman(err), 'error');
      });
    getDomains()
      .then((res) => {
        setDomains(
          res.domains
            .filter((d) => d.allowSubdomains)
            .map((d) => ({
              value: d.uuid,
              label: d.synced ? d.name : `${d.name} (unlinked)`,
            })),
        );
      })
      .catch((err) => {
        addToast(httpErrorToHuman(err), 'error');
      });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await axiosInstance.put('/api/admin/settings', {
        atlas: {
          enabled: form.enabled,
          ...(form.token_id.trim() ? { token_id: form.token_id.trim() } : {}),
          ...(form.token_secret.trim() ? { token_secret: form.token_secret.trim() } : {}),
          gateway_url: form.gateway_url.trim(),
          gateway_public_url: form.gateway_public_url.trim(),
          ...(form.gateway_shared_secret.trim() ? { gateway_shared_secret: form.gateway_shared_secret.trim() } : {}),
          max_ports: form.max_ports,
          max_session_minutes: form.max_session_minutes,
          require_subdomain: form.require_subdomain,
          first_subdomain_free: form.first_subdomain_free,
          subdomain_domain_uuids: form.subdomain_domain_uuids,
          default_tier: form.default_tier.trim() || null,
        },
      });
      addToast('Atlas settings saved.', 'success');
      if (form.token_id.trim()) setTokenIdSaved(true);
      if (form.token_secret.trim()) setTokenSecretSaved(true);
      if (form.gateway_shared_secret.trim()) setGatewaySecretSaved(true);
      setForm((prev) => ({
        ...prev,
        token_id: '',
        token_secret: '',
        gateway_shared_secret: '',
      }));
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await syncAtlasRegions();
      addToast(`Synced ${res.synced} Atlas locations.`, 'success');
      setForm((prev) => ({ ...prev, last_synced_at: new Date().toISOString() }));
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AdminSubContentContainer
      title='Atlas (Best performance, not 24/7)'
      contentRight={
        <Button
          size='xs'
          color='violet'
          variant='light'
          loading={syncing}
          leftSection={<FontAwesomeIcon icon={faRotate} />}
          onClick={sync}
        >
          Sync Locations
        </Button>
      }
    >
      <Stack gap='md'>
        <Text size='sm' c='dimmed'>
          1 isolated container per server backed by a persistent Volume. TCP only (max 3 ports), UDP/Bedrock/Geyser
          unsupported, subdomain required (first subdomain on Atlas is free). Stops cleanly before the 24-hour ceiling.
        </Text>

        <Switch
          label='Enable Atlas locations'
          checked={form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.currentTarget.checked })}
        />

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <PasswordInput
            label='Provider Token ID'
            placeholder={tokenIdSaved ? 'Saved — leave blank to keep' : 'Enter token ID'}
            value={form.token_id}
            onChange={(e) => setForm({ ...form, token_id: e.currentTarget.value })}
          />
          <PasswordInput
            label='Provider Token Secret'
            placeholder={tokenSecretSaved ? 'Saved — leave blank to keep' : 'Enter token secret'}
            value={form.token_secret}
            onChange={(e) => setForm({ ...form, token_secret: e.currentTarget.value })}
          />
          <TextInput
            label='Atlas Gateway Internal URL'
            value={form.gateway_url}
            onChange={(e) => setForm({ ...form, gateway_url: e.currentTarget.value })}
          />
          <TextInput
            label='Atlas Gateway Public URL (WebSocket)'
            placeholder='https://atlas.plugged.host'
            value={form.gateway_public_url}
            onChange={(e) => setForm({ ...form, gateway_public_url: e.currentTarget.value })}
          />
          <PasswordInput
            label='Gateway Shared Secret'
            placeholder={gatewaySecretSaved ? 'Saved — leave blank to keep' : 'Enter shared secret'}
            value={form.gateway_shared_secret}
            onChange={(e) => setForm({ ...form, gateway_shared_secret: e.currentTarget.value })}
          />
          <NumberInput
            label='Max Forwarded TCP Ports (1–3)'
            min={1}
            max={3}
            value={form.max_ports}
            onChange={(v) => setForm({ ...form, max_ports: Number(v) || 3 })}
          />
          <NumberInput
            label='Max Session Minutes (default 1430 = 23h50m)'
            min={5}
            max={1435}
            value={form.max_session_minutes}
            onChange={(v) => setForm({ ...form, max_session_minutes: Number(v) || 1430 })}
          />
          <TextInput
            label='Default Location Tier'
            placeholder='Free (leave blank for all plans)'
            description='Applied to newly synced Atlas locations (e.g. plus, premium). Leave blank for free.'
            value={form.default_tier}
            onChange={(e) => setForm({ ...form, default_tier: e.currentTarget.value })}
          />
          <MultiSelect
            label='Allowed Subdomain Domains'
            placeholder='All allowed domains (leave empty for all)'
            description='Restrict Atlas subdomains to selected Admin › Domains entries that allow subdomains.'
            clearable
            searchable
            data={domains}
            value={form.subdomain_domain_uuids}
            onChange={(value) => setForm({ ...form, subdomain_domain_uuids: value })}
          />
        </div>

        <Group>
          <Switch
            label='Require subdomain on Atlas creation'
            checked={form.require_subdomain}
            onChange={(e) => setForm({ ...form, require_subdomain: e.currentTarget.checked })}
          />
          <Switch
            label='First subdomain free on Atlas only'
            checked={form.first_subdomain_free}
            onChange={(e) => setForm({ ...form, first_subdomain_free: e.currentTarget.checked })}
          />
        </Group>

        <Group>
          <Button color='violet' loading={saving} onClick={save}>
            Save Atlas Settings
          </Button>
          {form.last_synced_at && (
            <Text size='xs' c='dimmed'>
              Last synced: {new Date(form.last_synced_at).toLocaleString()}
            </Text>
          )}
        </Group>
      </Stack>
    </AdminSubContentContainer>
  );
}
