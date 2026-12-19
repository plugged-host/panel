import { faCloud, faLayerGroup, faPlus, faRotate, faServer, faStop, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Badge, Group, Text as MantineText, Tabs } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ref, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router';
import { z } from 'zod';
import getLocations from '@/api/admin/locations/getLocations.ts';
import getNodes from '@/api/admin/nodes/getNodes.ts';
import {
  destroyEdgeNode,
  getAtlasOverview,
  getEdgeOverview,
  stopAtlasSandbox,
  syncAtlasRegions,
  syncEdgeRegions,
} from '@/api/admin/platforms.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import { AdminCan } from '@/elements/Can.tsx';
import AdminContentContainer from '@/elements/containers/AdminContentContainer.tsx';
import Table, { tableSelectionHeader } from '@/elements/data-display/Table.tsx';
import SelectionArea from '@/elements/dnd/SelectionArea.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import { adminNodeSchema } from '@/lib/schemas/admin/nodes.ts';
import { nodeTableColumns } from '@/lib/tableColumns.ts';
import LocationCreateOrUpdateModal from '@/pages/admin/locations/modals/LocationCreateOrUpdateModal.tsx';
import { useResource } from '@/plugins/resource/useResource.ts';
import { useSearchablePaginatedTable } from '@/plugins/resource/useSearchablePaginatedTable.ts';
import { useTableSelection } from '@/plugins/selection/useTableSelection.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import AdminPermissionGuard from '@/routers/guards/AdminPermissionGuard.tsx';
import NodeActionBar from './NodeActionBar.tsx';
import NodeCreateOrUpdate from './NodeCreateOrUpdate.tsx';
import NodeRow from './NodeRow.tsx';
import NodeView from './NodeView.tsx';

function EdgeTab() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'platforms', 'edge', 'overview'],
    queryFn: getEdgeOverview,
    refetchInterval: 10000,
  });

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncEdgeRegions();
      addToast(`Synced ${res.synced} Edge locations.`, 'success');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.locations.all() });
      queryClient.invalidateQueries({ queryKey: ['admin', 'platforms', 'edge', 'overview'] });
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDestroy = async (uuid: string, name: string) => {
    try {
      await destroyEdgeNode(uuid);
      addToast(`Destroyed empty Edge node ${name}.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'platforms', 'edge', 'overview'] });
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    }
  };

  return (
    <div className='space-y-4'>
      <Group justify='space-between' wrap='wrap'>
        <Group gap='xs'>
          <Badge color={data?.configured ? 'green' : 'gray'} variant='light'>
            {data?.configured ? 'DSS Active' : 'Not Configured'}
          </Badge>
          <Badge color='blue' variant='light'>
            Pause line: {data?.pausePercent ?? 90}%
          </Badge>
          <Badge color='gray' variant='light'>
            Max nodes / location:{' '}
            {data?.maxNodesPerLocation === 0 ? 'Unlimited' : (data?.maxNodesPerLocation ?? 'Unlimited')}
          </Badge>
          {data?.lastSyncedAt && (
            <MantineText size='xs' c='dimmed'>
              Last sync: {new Date(data.lastSyncedAt).toLocaleString()}
            </MantineText>
          )}
        </Group>
        <Button
          size='xs'
          color='blue'
          loading={syncing}
          leftSection={<FontAwesomeIcon icon={faRotate} />}
          onClick={handleSync}
        >
          Sync Edge Locations
        </Button>
      </Group>

      {data && data.jobs.length > 0 && (
        <div className='rounded-md border border-white/10 p-3 space-y-2'>
          <MantineText size='sm' fw={600}>
            Recent Provisioning Jobs
          </MantineText>
          {data.jobs.slice(0, 8).map((job) => (
            <Group key={job.uuid} justify='space-between'>
              <Group gap='xs'>
                <Badge size='sm' color={job.state === 'ready' ? 'green' : job.state === 'failed' ? 'red' : 'yellow'}>
                  {job.state}
                </Badge>
                <MantineText size='xs' c='dimmed'>
                  {job.step} · {job.uuid.slice(0, 8)}
                </MantineText>
              </Group>
              {job.error && (
                <MantineText size='xs' c='red'>
                  {job.error}
                </MantineText>
              )}
            </Group>
          ))}
        </div>
      )}

      <div className='overflow-x-auto rounded-md border border-white/10'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b border-white/10 text-left text-xs uppercase text-gray-400'>
              <th className='px-3 py-2'>Node</th>
              <th className='px-3 py-2'>Location</th>
              <th className='px-3 py-2'>Dedicated IP</th>
              <th className='px-3 py-2'>Specs</th>
              <th className='px-3 py-2'>State</th>
              <th className='px-3 py-2'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className='px-3 py-4 text-gray-400' colSpan={6}>
                  Loading Edge nodes…
                </td>
              </tr>
            )}
            {!isLoading && (data?.nodes.length ?? 0) === 0 && (
              <tr>
                <td className='px-3 py-4 text-gray-400' colSpan={6}>
                  No Edge nodes provisioned yet. The first server created in an Edge location provisions one
                  automatically.
                </td>
              </tr>
            )}
            {data?.nodes.map((node) => {
              const ip = typeof node.providerRef?.ip === 'string' ? node.providerRef.ip : '—';
              return (
                <tr key={node.uuid} className='border-b border-white/5'>
                  <td className='px-3 py-2 font-medium'>
                    <Link to={`/admin/nodes/${node.uuid}`} className='text-blue-400 hover:underline'>
                      {node.name}
                    </Link>
                  </td>
                  <td className='px-3 py-2'>{node.location.name}</td>
                  <td className='px-3 py-2 font-mono text-xs'>{ip}</td>
                  <td className='px-3 py-2 text-xs'>
                    16c / {Math.round(node.memory / 1024)} GB / {Math.round(node.disk / 1024)} GB
                  </td>
                  <td className='px-3 py-2'>
                    <Badge
                      size='sm'
                      color={
                        node.deploymentPaused
                          ? 'orange'
                          : node.provisionState === 'ready'
                            ? 'green'
                            : node.provisionState === 'failed'
                              ? 'red'
                              : 'yellow'
                      }
                    >
                      {node.deploymentPaused
                        ? `paused (${node.pausePercentOverride ?? 90}%)`
                        : (node.provisionState ?? 'ready')}
                    </Badge>
                  </td>
                  <td className='px-3 py-2'>
                    <Button
                      size='xs'
                      color='red'
                      variant='subtle'
                      leftSection={<FontAwesomeIcon icon={faTrash} />}
                      onClick={() => handleDestroy(node.uuid, node.name)}
                    >
                      Destroy
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlasTab() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'platforms', 'atlas', 'overview'],
    queryFn: getAtlasOverview,
    refetchInterval: 10000,
  });

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncAtlasRegions();
      addToast(`Synced ${res.synced} Atlas locations.`, 'success');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.locations.all() });
      queryClient.invalidateQueries({ queryKey: ['admin', 'platforms', 'atlas', 'overview'] });
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleStop = async (serverUuid: string) => {
    try {
      await stopAtlasSandbox(serverUuid);
      addToast('Atlas server stopped and volume saved.', 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'platforms', 'atlas', 'overview'] });
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    }
  };

  return (
    <div className='space-y-4'>
      <Group justify='space-between' wrap='wrap'>
        <Group gap='xs'>
          <Badge color={data?.gatewayHealthy ? 'green' : 'red'} variant='light'>
            {data?.gatewayHealthy ? 'Atlas Gateway Online' : 'Gateway Offline'}
          </Badge>
          <Badge color='violet' variant='light'>
            TCP only · Max {data?.maxPorts ?? 3} ports
          </Badge>
          <Badge color='gray' variant='light'>
            Session cap: {data?.maxSessionMinutes ?? 1430}m (not 24/7)
          </Badge>
        </Group>
        <Button
          size='xs'
          color='violet'
          loading={syncing}
          leftSection={<FontAwesomeIcon icon={faRotate} />}
          onClick={handleSync}
        >
          Sync Atlas Locations
        </Button>
      </Group>

      <div className='overflow-x-auto rounded-md border border-white/10'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b border-white/10 text-left text-xs uppercase text-gray-400'>
              <th className='px-3 py-2'>Server</th>
              <th className='px-3 py-2'>Owner</th>
              <th className='px-3 py-2'>Region</th>
              <th className='px-3 py-2'>State</th>
              <th className='px-3 py-2'>Volume</th>
              <th className='px-3 py-2'>Ports</th>
              <th className='px-3 py-2'>Session Expires</th>
              <th className='px-3 py-2'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className='px-3 py-4 text-gray-400' colSpan={8}>
                  Loading Atlas servers…
                </td>
              </tr>
            )}
            {!isLoading && (data?.sandboxes.length ?? 0) === 0 && (
              <tr>
                <td className='px-3 py-4 text-gray-400' colSpan={8}>
                  No Atlas servers created yet. Each Atlas server runs in its own isolated container with persistent
                  volume storage.
                </td>
              </tr>
            )}
            {data?.sandboxes.map((sb) => (
              <tr key={sb.serverUuid} className='border-b border-white/5'>
                <td className='px-3 py-2 font-medium'>
                  <Link to={`/admin/servers/${sb.serverUuid}`} className='text-violet-400 hover:underline'>
                    {sb.serverName ?? sb.serverUuid.slice(0, 8)}
                  </Link>
                </td>
                <td className='px-3 py-2 text-xs'>{sb.ownerUsername ?? '—'}</td>
                <td className='px-3 py-2 text-xs'>{sb.region}</td>
                <td className='px-3 py-2'>
                  <Badge
                    size='sm'
                    color={
                      sb.state === 'running'
                        ? 'green'
                        : sb.state === 'expired'
                          ? 'orange'
                          : sb.state === 'error'
                            ? 'red'
                            : 'gray'
                    }
                  >
                    {sb.state}
                  </Badge>
                </td>
                <td className='px-3 py-2 font-mono text-xs'>{sb.volumeName}</td>
                <td className='px-3 py-2 text-xs'>
                  {sb.tunnelEndpoints.length}/{sb.maxPorts} TCP
                </td>
                <td className='px-3 py-2 text-xs'>{sb.expiresAt ? new Date(sb.expiresAt).toLocaleString() : '—'}</td>
                <td className='px-3 py-2'>
                  {sb.state === 'running' && (
                    <Button
                      size='xs'
                      color='orange'
                      variant='subtle'
                      leftSection={<FontAwesomeIcon icon={faStop} />}
                      onClick={() => handleStop(sb.serverUuid)}
                    >
                      Stop
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodesContainer() {
  const { t } = useTranslations();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [locationModalDismissed, setLocationModalDismissed] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>('core');

  const {
    data: nodes,
    loading,
    error,
    search,
    setSearch,
    setPage,
    setPerPage,
  } = useSearchablePaginatedTable({
    queryKey: queryKeys.admin.nodes.all(),
    fetcher: getNodes,
  });

  const coreNodes = nodes?.data.filter((n) => (n.platform ?? 'core') === 'core' && n.role !== 'atlas') ?? [];

  const {
    selected: selectedNodes,
    setSelected: setSelectedNodes,
    toggle: toggleNode,
    clear: clearSelectedNodes,
    selectAll,
    allSelected,
    selectionAreaProps,
  } = useTableSelection<z.infer<typeof adminNodeSchema>>({ items: coreNodes });

  const { data: locationsProbe } = useResource({
    queryKey: [...queryKeys.admin.locations.all(), 'probe'],
    queryFn: () => getLocations(1),
    silent: true,
  });
  const showLocationModal = !locationModalDismissed && locationsProbe !== undefined && locationsProbe.data.length === 0;

  const columns = [
    tableSelectionHeader({
      checked: allSelected,
      indeterminate: selectedNodes.size > 0 && !allSelected,
      onChange: (checked) => (checked ? selectAll() : clearSelectedNodes()),
    }),
    ...nodeTableColumns(),
  ];

  return (
    <>
      <AdminContentContainer
        title={t('pages.admin.nodes.title', {})}
        search={activeTab === 'core' ? search : undefined}
        setSearch={activeTab === 'core' ? setSearch : undefined}
        contentRight={
          activeTab === 'core' ? (
            <AdminCan action='nodes.create'>
              <Button
                onClick={() => navigate('/admin/nodes/new')}
                color='blue'
                leftSection={<FontAwesomeIcon icon={faPlus} />}
              >
                {t('common.button.create', {})}
              </Button>
            </AdminCan>
          ) : undefined
        }
        registry={window.extensionContext.extensionRegistry.pages.admin.nodes.container}
      >
        <Tabs value={activeTab} onChange={setActiveTab} className='mb-4'>
          <Tabs.List className='mb-4'>
            <Tabs.Tab value='core' leftSection={<FontAwesomeIcon icon={faServer} />}>
              Core
            </Tabs.Tab>
            <Tabs.Tab value='edge' leftSection={<FontAwesomeIcon icon={faCloud} />}>
              Edge
            </Tabs.Tab>
            <Tabs.Tab value='atlas' leftSection={<FontAwesomeIcon icon={faLayerGroup} />}>
              Atlas
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value='core'>
            <NodeActionBar selectedNodes={selectedNodes} setSelectedNodes={setSelectedNodes} />

            <SelectionArea {...selectionAreaProps}>
              <Table
                columns={columns}
                loading={loading}
                pagination={nodes}
                onPageSelect={setPage}
                onPerPageSelect={setPerPage}
                error={error}
              >
                {coreNodes.map((node) => (
                  <SelectionArea.Selectable key={node.uuid} item={node}>
                    {(innerRef: Ref<HTMLElement>) => (
                      <NodeRow
                        key={node.uuid}
                        node={node}
                        ref={innerRef as Ref<HTMLTableRowElement>}
                        isSelected={selectedNodes.has(node.uuid)}
                        onSelectionChange={(selected, range) => toggleNode(node, selected, range)}
                      />
                    )}
                  </SelectionArea.Selectable>
                ))}
              </Table>
            </SelectionArea>
          </Tabs.Panel>

          <Tabs.Panel value='edge'>
            <EdgeTab />
          </Tabs.Panel>

          <Tabs.Panel value='atlas'>
            <AtlasTab />
          </Tabs.Panel>
        </Tabs>
      </AdminContentContainer>

      <LocationCreateOrUpdateModal
        opened={showLocationModal}
        onClose={() => setLocationModalDismissed(true)}
        onLocationCreated={() => {
          setLocationModalDismissed(true);
          queryClient.invalidateQueries({ queryKey: queryKeys.admin.locations.all() });
        }}
      />
    </>
  );
}

export default function AdminNodes() {
  return (
    <Routes>
      <Route path='/' element={<NodesContainer />} />
      <Route path='/:id/*' element={<NodeView />} />
      <Route element={<AdminPermissionGuard permission='nodes.create' />}>
        <Route path='/new' element={<NodeCreateOrUpdate />} />
      </Route>
    </Routes>
  );
}
