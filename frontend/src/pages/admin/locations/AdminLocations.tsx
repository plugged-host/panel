import { faPlus, faRotate } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Group, Tabs } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router';
import getLocations from '@/api/admin/locations/getLocations.ts';
import { syncAtlasRegions, syncEdgeRegions } from '@/api/admin/platforms.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import { AdminCan } from '@/elements/Can.tsx';
import AdminContentContainer from '@/elements/containers/AdminContentContainer.tsx';
import Table from '@/elements/data-display/Table.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import { locationTableColumns } from '@/lib/tableColumns.ts';
import { useSearchablePaginatedTable } from '@/plugins/resource/useSearchablePaginatedTable.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import AdminPermissionGuard from '@/routers/guards/AdminPermissionGuard.tsx';
import LocationCreateOrUpdate from './LocationCreateOrUpdate.tsx';
import LocationRow from './LocationRow.tsx';
import LocationView from './LocationView.tsx';

function LocationsContainer() {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [platformTab, setPlatformTab] = useState<string | null>('all');
  const [syncing, setSyncing] = useState<'edge' | 'atlas' | null>(null);

  const {
    data: locations,
    loading,
    error,
    search,
    setSearch,
    setPage,
    setPerPage,
  } = useSearchablePaginatedTable({
    queryKey: queryKeys.admin.locations.all(),
    fetcher: getLocations,
  });

  const handleSync = async (platform: 'edge' | 'atlas') => {
    setSyncing(platform);
    try {
      const res = platform === 'edge' ? await syncEdgeRegions() : await syncAtlasRegions();
      addToast(`Synced ${res.synced} ${platform === 'edge' ? 'Edge' : 'Atlas'} locations.`, 'success');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.locations.all() });
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
    } finally {
      setSyncing(null);
    }
  };

  const visibleLocations =
    locations?.data.filter((loc) => (platformTab === 'all' ? true : (loc.platform ?? 'core') === platformTab)) ?? [];

  return (
    <AdminContentContainer
      title={t('pages.admin.locations.title', {})}
      search={search}
      setSearch={setSearch}
      contentRight={
        <AdminCan action='locations.create'>
          <Group gap='xs'>
            <Button
              size='xs'
              variant='light'
              loading={syncing === 'edge'}
              leftSection={<FontAwesomeIcon icon={faRotate} />}
              onClick={() => handleSync('edge')}
            >
              Sync Edge
            </Button>
            <Button
              size='xs'
              variant='light'
              color='violet'
              loading={syncing === 'atlas'}
              leftSection={<FontAwesomeIcon icon={faRotate} />}
              onClick={() => handleSync('atlas')}
            >
              Sync Atlas
            </Button>
            <Button
              onClick={() => navigate('/admin/locations/new')}
              color='blue'
              leftSection={<FontAwesomeIcon icon={faPlus} />}
            >
              {t('common.button.create', {})}
            </Button>
          </Group>
        </AdminCan>
      }
      registry={window.extensionContext.extensionRegistry.pages.admin.locations.container}
    >
      <Tabs value={platformTab} onChange={setPlatformTab} className='mb-4'>
        <Tabs.List>
          <Tabs.Tab value='all'>All</Tabs.Tab>
          <Tabs.Tab value='core'>Core</Tabs.Tab>
          <Tabs.Tab value='edge'>Edge</Tabs.Tab>
          <Tabs.Tab value='atlas'>Atlas</Tabs.Tab>
        </Tabs.List>
      </Tabs>

      <Table
        columns={locationTableColumns()}
        loading={loading}
        error={error}
        pagination={locations}
        onPageSelect={setPage}
        onPerPageSelect={setPerPage}
      >
        {visibleLocations.map((location) => (
          <LocationRow key={location.uuid} location={location} />
        ))}
      </Table>
    </AdminContentContainer>
  );
}

export default function AdminLocations() {
  return (
    <Routes>
      <Route path='/' element={<LocationsContainer />} />
      <Route path='/:id/*' element={<LocationView />} />
      <Route element={<AdminPermissionGuard permission='locations.create' />}>
        <Route path='/new' element={<LocationCreateOrUpdate />} />
      </Route>
    </Routes>
  );
}
