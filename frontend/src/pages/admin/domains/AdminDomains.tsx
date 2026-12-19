// plugged.host: Admin › Domains, the Cloudflare zones for server subdomains and internal DNS (e.g. Edge nodes).
import { faPen, faRotate, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Badge, PasswordInput, Switch } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import createDomain from '@/api/admin/domains/createDomain.ts';
import deleteDomain from '@/api/admin/domains/deleteDomain.ts';
import getDomains from '@/api/admin/domains/getDomains.ts';
import syncDomain from '@/api/admin/domains/syncDomain.ts';
import updateDomain from '@/api/admin/domains/updateDomain.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import ActionIcon from '@/elements/buttons/ActionIcon.tsx';
import Button from '@/elements/buttons/Button.tsx';
import AdminContentContainer from '@/elements/containers/AdminContentContainer.tsx';
import Table, { TableData, TableRow } from '@/elements/data-display/Table.tsx';
import TextInput from '@/elements/input/TextInput.tsx';
import Group from '@/elements/layout/Group.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import ConfirmationModal from '@/elements/modals/ConfirmationModal.tsx';
import { Modal, ModalFooter } from '@/elements/modals/Modal.tsx';
import Tooltip from '@/elements/overlays/Tooltip.tsx';
import ResourceView from '@/elements/ResourceView.tsx';
import FormattedTimestamp from '@/elements/time/FormattedTimestamp.tsx';
import Text from '@/elements/typography/Text.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import { adminDomainSchema } from '@/lib/schemas/admin/domains.ts';
import { useResource } from '@/plugins/resource/useResource.ts';
import { useAdminCan } from '@/plugins/usePermissions.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

type Domain = z.infer<typeof adminDomainSchema>;

const base = 'pages.admin.domains';

function CreateModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const [allowSubdomains, setAllowSubdomains] = useState(true);
  const [loading, setLoading] = useState(false);

  const close = () => {
    setName('');
    setToken('');
    setAllowSubdomains(true);
    onClose();
  };

  const create = () => {
    setLoading(true);
    createDomain(name.trim(), token.trim() || undefined, allowSubdomains)
      .then((domain) => {
        addToast(t(`${base}.toast.created`, { name: domain.name }), 'success');
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.domains.all() });
        close();
      })
      .catch((error) => addToast(httpErrorToHuman(error), 'error'))
      .finally(() => setLoading(false));
  };

  return (
    <Modal opened={opened} onClose={close} title={t(`${base}.create.title`, {})}>
      <Stack gap='md'>
        <TextInput
          label={t(`${base}.create.name`, {})}
          description={t(`${base}.create.nameDescription`, {})}
          placeholder='example.com'
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          maxLength={253}
          data-autofocus
          required
        />
        <PasswordInput
          label='Cloudflare API Token (optional)'
          description='Leave blank to use the global token from Settings › Hosting › Subdomains.'
          placeholder='Zone:Read + DNS:Edit token for this domain'
          value={token}
          onChange={(e) => setToken(e.currentTarget.value)}
        />
        <Switch
          label='Allow player subdomains'
          description='Turn off to keep this domain strictly for internal DNS (e.g. Edge nodes).'
          checked={allowSubdomains}
          onChange={(e) => setAllowSubdomains(e.currentTarget.checked)}
        />
      </Stack>

      <ModalFooter>
        <Button onClick={create} loading={loading} disabled={!name.trim().includes('.')}>
          {t(`${base}.create.button`, {})}
        </Button>
        <Button variant='default' onClick={close}>
          {t('common.button.cancel', {})}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function EditModal({ domain, onClose }: { domain: Domain | null; onClose: () => void }) {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [token, setToken] = useState('');
  const [clearToken, setClearToken] = useState(false);
  const [allowSubdomains, setAllowSubdomains] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!domain) return;
    setToken('');
    setClearToken(false);
    setAllowSubdomains(domain.allowSubdomains);
  }, [domain]);

  const save = () => {
    if (!domain) return;
    setLoading(true);
    const payload: { cloudflare_token?: string | null; allow_subdomains?: boolean } = {
      allow_subdomains: allowSubdomains,
    };
    if (clearToken) {
      payload.cloudflare_token = null;
    } else if (token.trim()) {
      payload.cloudflare_token = token.trim();
    }
    updateDomain(domain.uuid, payload)
      .then(() => {
        addToast(`Updated ${domain.name}.`, 'success');
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.domains.all() });
        onClose();
      })
      .catch((error) => addToast(httpErrorToHuman(error), 'error'))
      .finally(() => setLoading(false));
  };

  return (
    <Modal opened={domain !== null} onClose={onClose} title={domain ? `Edit ${domain.name}` : 'Edit domain'}>
      <Stack gap='md'>
        <PasswordInput
          label='Cloudflare API Token'
          description={
            domain?.hasToken
              ? 'This domain has its own saved token. Enter a new token to replace it, or toggle clear below to use the global default.'
              : 'Currently using the global token. Enter a token to give this domain its own.'
          }
          placeholder={domain?.hasToken ? 'Saved — leave blank to keep' : 'Optional per-domain token'}
          value={token}
          disabled={clearToken}
          onChange={(e) => setToken(e.currentTarget.value)}
        />
        {domain?.hasToken && (
          <Switch
            label='Clear per-domain token (use global default)'
            checked={clearToken}
            onChange={(e) => setClearToken(e.currentTarget.checked)}
          />
        )}
        <Switch
          label='Allow player subdomains'
          description='When off, players and Atlas cannot pick this domain; Edge node DNS still works.'
          checked={allowSubdomains}
          onChange={(e) => setAllowSubdomains(e.currentTarget.checked)}
        />
      </Stack>

      <ModalFooter>
        <Button onClick={save} loading={loading}>
          {t('common.button.save', {})}
        </Button>
        <Button variant='default' onClick={onClose}>
          {t('common.button.cancel', {})}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function DomainRow({
  domain,
  onEdit,
  onDelete,
}: {
  domain: Domain;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const canUpdate = useAdminCan('domains.update');
  const canDelete = useAdminCan('domains.delete');
  const [syncing, setSyncing] = useState(false);

  const sync = () => {
    setSyncing(true);
    syncDomain(domain.uuid)
      .then(() => addToast(t(`${base}.toast.synced`, { name: domain.name }), 'success'))
      .catch((error) => addToast(httpErrorToHuman(error), 'error'))
      .finally(() => {
        setSyncing(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.domains.all() });
      });
  };

  return (
    <TableRow>
      <TableData>
        <Text size='sm' fw={500}>
          {domain.name}
        </Text>
      </TableData>
      <TableData>
        <Text size='sm' c={domain.synced ? undefined : 'red'}>
          {domain.synced ? t(`${base}.zone.linked`, {}) : t(`${base}.zone.missing`, {})}
        </Text>
      </TableData>
      <TableData>
        <Badge size='sm' variant='light' color={domain.hasToken ? 'cyan' : 'gray'}>
          {domain.hasToken ? 'Own token' : 'Default'}
        </Badge>
      </TableData>
      <TableData>
        <Badge size='sm' variant='light' color={domain.allowSubdomains ? 'green' : 'gray'}>
          {domain.allowSubdomains ? 'Allowed' : 'DNS only'}
        </Badge>
      </TableData>
      <TableData>
        <Text size='sm'>{domain.subdomains}</Text>
      </TableData>
      <TableData>
        <FormattedTimestamp timestamp={domain.created} />
      </TableData>
      <TableData className='text-end'>
        <Group gap='xs' justify='flex-end' wrap='nowrap'>
          {canUpdate && (
            <Tooltip label='Edit token & subdomains'>
              <ActionIcon variant='default' aria-label='Edit domain' onClick={onEdit}>
                <FontAwesomeIcon icon={faPen} />
              </ActionIcon>
            </Tooltip>
          )}
          {canUpdate && (
            <Tooltip label={t(`${base}.button.sync`, {})}>
              <ActionIcon variant='default' aria-label={t(`${base}.button.sync`, {})} loading={syncing} onClick={sync}>
                <FontAwesomeIcon icon={faRotate} />
              </ActionIcon>
            </Tooltip>
          )}
          {canDelete && (
            <Tooltip label={t(`${base}.button.delete`, {})}>
              <ActionIcon variant='default' aria-label={t(`${base}.button.delete`, {})} onClick={onDelete}>
                <FontAwesomeIcon icon={faTrash} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </TableData>
    </TableRow>
  );
}

export default function AdminDomains() {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const canCreate = useAdminCan('domains.create');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Domain | null>(null);
  const [deleting, setDeleting] = useState<Domain | null>(null);

  const resource = useResource({
    queryKey: queryKeys.admin.domains.all(),
    queryFn: getDomains,
  });

  const remove = async () => {
    if (!deleting) return;

    try {
      await deleteDomain(deleting.uuid);
      addToast(t(`${base}.toast.deleted`, { name: deleting.name }), 'success');
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.domains.all() });
    } catch (error) {
      addToast(httpErrorToHuman(error), 'error');
    }
  };

  return (
    <AdminContentContainer
      title={t(`${base}.title`, {})}
      contentRight={canCreate ? <Button onClick={() => setCreating(true)}>{t(`${base}.button.add`, {})}</Button> : undefined}
    >
      <CreateModal opened={creating} onClose={() => setCreating(false)} />
      <EditModal domain={editing} onClose={() => setEditing(null)} />
      <ConfirmationModal
        opened={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t(`${base}.delete.title`, {})}
        confirm={t(`${base}.button.delete`, {})}
        onConfirmed={remove}
      >
        <Text size='sm'>
          {deleting && deleting.subdomains > 0
            ? t(`${base}.delete.bodyWithSubdomains`, { name: deleting.name, count: deleting.subdomains })
            : t(`${base}.delete.body`, { name: deleting?.name ?? '' })}
        </Text>
      </ConfirmationModal>

      <ResourceView resource={resource}>
        {(overview) => (
          <Stack gap='md'>
            <Text size='sm' c='dimmed'>
              {overview.tokenSet
                ? t(`${base}.description`, {})
                : 'No global Cloudflare token set. You can supply a token per domain when adding one, or set a default in'}{' '}
              <Link to='/admin/settings/hosting/subdomains' className='text-(--mantine-color-anchor) hover:underline'>
                {t(`${base}.settingsLink`, {})}
              </Link>
            </Text>

            <Table
              columns={[
                t(`${base}.table.name`, {}),
                t(`${base}.table.zone`, {}),
                'Token',
                'Subdomains',
                t(`${base}.table.subdomains`, {}),
                t(`${base}.table.created`, {}),
                '',
              ]}
              pagination={{
                total: overview.domains.length,
                perPage: Math.max(overview.domains.length, 1),
                page: 1,
                data: overview.domains,
              }}
              empty={
                <Text size='sm' c='dimmed'>
                  {t(`${base}.empty`, {})}
                </Text>
              }
            >
              {overview.domains.map((domain) => (
                <DomainRow
                  key={domain.uuid}
                  domain={domain}
                  onEdit={() => setEditing(domain)}
                  onDelete={() => setDeleting(domain)}
                />
              ))}
            </Table>
          </Stack>
        )}
      </ResourceView>
    </AdminContentContainer>
  );
}
