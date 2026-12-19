// plugged.host: Admin › Settings › Hosting › Edge (DSS credentials, specs, and auto-sync)
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { NumberInput, PasswordInput, Select, Switch, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import getDomains from '@/api/admin/domains/getDomains.ts';
import { syncEdgeRegions } from '@/api/admin/platforms.ts';
import { axiosInstance, httpErrorToHuman } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import AdminSubContentContainer from '@/elements/containers/AdminSubContentContainer.tsx';
import Group from '@/elements/layout/Group.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import Text from '@/elements/typography/Text.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';

interface EdgeFormState {
  enabled: boolean;
  api_token: string;
  org_slug: string;
  app_prefix: string;
  node_domain_uuid: string;
  node_image: string;
  node_memory_mb: number;
  node_vcpus: number;
  node_cpu_kind: string;
  node_volume_gb: number;
  pause_percent: number;
  port_ranges: string;
  max_nodes_per_location: number;
  idle_reap_minutes: number;
  default_tier: string;
  last_synced_at: string | null;
}

const defaults: EdgeFormState = {
  enabled: false,
  api_token: '',
  org_slug: 'personal',
  app_prefix: 'ph-edge',
  node_domain_uuid: '',
  node_image: '',
  node_memory_mb: 131072,
  node_vcpus: 16,
  node_cpu_kind: 'performance',
  node_volume_gb: 500,
  pause_percent: 90,
  port_ranges: '25500-25599',
  max_nodes_per_location: 0,
  idle_reap_minutes: 0,
  default_tier: '',
  last_synced_at: null,
};

export default function EdgeContainer() {
  const { addToast } = useToast();
  const [form, setForm] = useState<EdgeFormState>(defaults);
  const [domains, setDomains] = useState<{ value: string; label: string }[]>([]);
  const [tokenSaved, setTokenSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    axiosInstance
      .get('/api/admin/settings')
      .then(({ data }) => {
        const edge = data?.settings?.edge as Record<string, unknown> | undefined;
        if (!edge) return;
        setTokenSaved(Boolean(edge.api_token));
        setForm({
          enabled: Boolean(edge.enabled),
          api_token: '',
          org_slug: String(edge.org_slug ?? 'personal'),
          app_prefix: String(edge.app_prefix ?? 'ph-edge'),
          node_domain_uuid: String(edge.node_domain_uuid ?? ''),
          node_image: String(edge.node_image ?? ''),
          node_memory_mb: Number(edge.node_memory_mb ?? 131072),
          node_vcpus: Number(edge.node_vcpus ?? 16),
          node_cpu_kind: String(edge.node_cpu_kind ?? 'performance'),
          node_volume_gb: Number(edge.node_volume_gb ?? 500),
          pause_percent: Number(edge.pause_percent ?? 90),
          port_ranges: String(edge.port_ranges ?? '25500-25599'),
          max_nodes_per_location: Number(edge.max_nodes_per_location ?? 0),
          idle_reap_minutes: Number(edge.idle_reap_minutes ?? 0),
          default_tier: String(edge.default_tier ?? ''),
          last_synced_at: (edge.last_synced_at as string | null) ?? null,
        });
      })
      .catch((err) => {
        addToast(httpErrorToHuman(err), 'error');
      });
    getDomains()
      .then((res) => {
        setDomains(
          res.domains.map((d) => ({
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
        edge: {
          enabled: form.enabled,
          ...(form.api_token.trim() ? { api_token: form.api_token.trim() } : {}),
          org_slug: form.org_slug.trim(),
          app_prefix: form.app_prefix.trim(),
          node_domain_uuid: form.node_domain_uuid.trim() || null,
          node_image: form.node_image.trim(),
          node_memory_mb: form.node_memory_mb,
          node_vcpus: form.node_vcpus,
          node_cpu_kind: form.node_cpu_kind.trim(),
          node_volume_gb: form.node_volume_gb,
          pause_percent: form.pause_percent,
          port_ranges: form.port_ranges.trim(),
          max_nodes_per_location: form.max_nodes_per_location,
          idle_reap_minutes: form.idle_reap_minutes,
          default_tier: form.default_tier.trim() || null,
        },
      });
      addToast('Edge settings saved.', 'success');
      if (form.api_token.trim()) {
        setTokenSaved(true);
      }
      setForm((prev) => ({ ...prev, api_token: '' }));
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await syncEdgeRegions();
      addToast(`Synced ${res.synced} Edge locations.`, 'success');
      setForm((prev) => ({ ...prev, last_synced_at: new Date().toISOString() }));
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AdminSubContentContainer
      title='Edge (Dynamic Stock System)'
      contentRight={
        <Button
          size='xs'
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
          Auto-provisions 128 GB RAM / 16-core nodes with dedicated IPv4 and Wings on demand. Pauses deployment at 90%
          and triggers the next node automatically. User-facing UI always says Edge.
        </Text>

        <Switch
          label='Enable Edge dynamic provisioning'
          checked={form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.currentTarget.checked })}
        />

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <PasswordInput
            label='Provider API Token'
            placeholder={tokenSaved ? 'Saved — leave blank to keep' : 'Enter org deploy token'}
            value={form.api_token}
            onChange={(e) => setForm({ ...form, api_token: e.currentTarget.value })}
          />
          <TextInput
            label='Organization Slug'
            value={form.org_slug}
            onChange={(e) => setForm({ ...form, org_slug: e.currentTarget.value })}
          />
          <TextInput
            label='App / Hostname Prefix'
            value={form.app_prefix}
            onChange={(e) => setForm({ ...form, app_prefix: e.currentTarget.value })}
          />
          <Select
            label='Node DNS Domain'
            placeholder='Select a domain'
            clearable
            searchable
            data={domains}
            value={form.node_domain_uuid || null}
            onChange={(value) => setForm({ ...form, node_domain_uuid: value ?? '' })}
          />
          <TextInput
            label='Edge Node OCI Image'
            placeholder='registry.example.com/ph-edge-node:latest'
            value={form.node_image}
            onChange={(e) => setForm({ ...form, node_image: e.currentTarget.value })}
          />
          <TextInput
            label='Game Port Ranges (TCP + UDP)'
            value={form.port_ranges}
            onChange={(e) => setForm({ ...form, port_ranges: e.currentTarget.value })}
          />
          <Select
            label='CPU Class'
            data={[
              { value: 'performance', label: 'Performance (16c / 128 GB)' },
              { value: 'shared', label: 'Shared (up to 8c / 16 GB)' },
            ]}
            value={form.node_cpu_kind}
            onChange={(value) => setForm({ ...form, node_cpu_kind: value ?? 'performance' })}
          />
          <NumberInput
            label='Memory per Node (MiB)'
            value={form.node_memory_mb}
            onChange={(v) => setForm({ ...form, node_memory_mb: Number(v) || 131072 })}
          />
          <NumberInput
            label='vCPUs per Node'
            value={form.node_vcpus}
            onChange={(v) => setForm({ ...form, node_vcpus: Number(v) || 16 })}
          />
          <NumberInput
            label='Volume Size per Node (GiB, max 500)'
            min={10}
            max={500}
            value={form.node_volume_gb}
            onChange={(v) => setForm({ ...form, node_volume_gb: Number(v) || 500 })}
          />
          <NumberInput
            label='Deployment Pause Line (%)'
            min={50}
            max={100}
            value={form.pause_percent}
            onChange={(v) => setForm({ ...form, pause_percent: Number(v) || 90 })}
          />
          <NumberInput
            label='Max Nodes per Location (0 = unlimited)'
            min={0}
            value={form.max_nodes_per_location}
            onChange={(v) => setForm({ ...form, max_nodes_per_location: Number(v) || 0 })}
          />
          <NumberInput
            label='Idle Reap Minutes (0 = off)'
            min={0}
            value={form.idle_reap_minutes}
            onChange={(v) => setForm({ ...form, idle_reap_minutes: Number(v) || 0 })}
          />
          <TextInput
            label='Default Location Tier'
            placeholder='Free (leave blank for all plans)'
            description='Applied to newly synced Edge locations (e.g. plus, premium). Leave blank for free.'
            value={form.default_tier}
            onChange={(e) => setForm({ ...form, default_tier: e.currentTarget.value })}
          />
        </div>

        <Group>
          <Button color='blue' loading={saving} onClick={save}>
            Save Edge Settings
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
