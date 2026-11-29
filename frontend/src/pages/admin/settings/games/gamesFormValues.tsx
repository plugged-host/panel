// plugged.host: Admin › Settings › Hosting › Games
import { UseFormReturnType } from '@mantine/form';
import { z } from 'zod';
import type { FieldDef } from '@/elements/form-engine/index.ts';
import { adminSettingsGamesSchema, adminSettingsGamesStoreSchema } from '@/lib/schemas/admin/settings.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import GameCatalogField from './GameCatalogField.tsx';

type GamesFormValues = z.infer<typeof adminSettingsGamesSchema>;

export const gamesEmptyFormValues: GamesFormValues = {
  createEnabled: false,
  sortByPopularity: true,
  catalog: [],
  limitAllocations: 1,
  limitDatabases: 0,
  limitBackups: 0,
  limitSchedules: 0,
  allowResizing: false,
  allowDeleting: false,
  transferEnabled: false,
  transferCooldownHours: 24,
  transferAttempts: 2,
  transferParallel: 2,
  transferStallMinutes: 10,
  transferFinalizeMinutes: 20,
  maxServers: 0,
  allowanceCpu: 0,
  allowanceMemory: 0,
  allowanceDisk: 0,
  dedicatedName: '',
};

// The section also holds the Minecraft tab's fields, which that tab saves.
export const gamesToFormValues = ({
  minecraftCurseforgeKey: _key,
  minecraftSpigot: _spigot,
  minecraftUserAgent: _userAgent,
  minecraftLogCheck: _logCheck,
  ...games
}: z.infer<typeof adminSettingsGamesStoreSchema>): Partial<GamesFormValues> => games;

export function useGamesFormFields(
  form: UseFormReturnType<GamesFormValues>,
  noprofitConnected: boolean,
): FieldDef<GamesFormValues>[] {
  const { t } = useTranslations();
  const page = 'pages.admin.settings.tabs.games.page.form';

  return [
    {
      type: 'switch',
      name: 'createEnabled',
      label: t(`${page}.createEnabled`, {}),
      description: t(`${page}.createEnabledDescription`, {}),
    },
    {
      type: 'switch',
      name: 'sortByPopularity',
      label: t(`${page}.sortByPopularity`, {}),
      description: t(`${page}.sortByPopularityDescription`, {}),
    },
    {
      type: 'switch',
      name: 'allowResizing',
      label: t(`${page}.allowResizing`, {}),
      description: t(`${page}.allowResizingDescription`, {}),
    },
    {
      type: 'switch',
      name: 'allowDeleting',
      label: t(`${page}.allowDeleting`, {}),
      description: t(`${page}.allowDeletingDescription`, {}),
    },
    {
      type: 'number',
      name: 'maxServers',
      label: t(`${page}.maxServers`, {}),
      description: t(`${page}.maxServersDescription`, {}),
      required: true,
      props: { min: 0, max: 1000 },
    },
    {
      type: 'divider',
      name: 'transferDivider',
      label: t(`${page}.transfers`, {}),
    },
    {
      type: 'switch',
      name: 'transferEnabled',
      label: t(`${page}.transferEnabled`, {}),
      description: t(`${page}.transferEnabledDescription`, {}),
    },
    {
      type: 'number',
      name: 'transferCooldownHours',
      label: t(`${page}.transferCooldownHours`, {}),
      description: t(`${page}.transferCooldownHoursDescription`, {}),
      required: true,
      props: { min: 0, max: 720 },
    },
    {
      type: 'number',
      name: 'transferAttempts',
      label: t(`${page}.transferAttempts`, {}),
      description: t(`${page}.transferAttemptsDescription`, {}),
      required: true,
      props: { min: 1, max: 5 },
    },
    {
      type: 'number',
      name: 'transferParallel',
      label: t(`${page}.transferParallel`, {}),
      description: t(`${page}.transferParallelDescription`, {}),
      required: true,
      props: { min: 1, max: 10 },
    },
    {
      type: 'number',
      name: 'transferStallMinutes',
      label: t(`${page}.transferStallMinutes`, {}),
      description: t(`${page}.transferStallMinutesDescription`, {}),
      required: true,
      props: { min: 2, max: 120 },
    },
    {
      type: 'number',
      name: 'transferFinalizeMinutes',
      label: t(`${page}.transferFinalizeMinutes`, {}),
      description: t(`${page}.transferFinalizeMinutesDescription`, {}),
      required: true,
      props: { min: 5, max: 240 },
    },
    {
      type: 'divider',
      name: 'limitsDivider',
      label: t(`${page}.limits`, {}),
    },
    {
      type: 'number',
      name: 'limitAllocations',
      label: t(`${page}.limitAllocations`, {}),
      required: true,
      props: { min: 1, max: 100 },
    },
    {
      type: 'number',
      name: 'limitDatabases',
      label: t(`${page}.limitDatabases`, {}),
      required: true,
      props: { min: 0, max: 100 },
    },
    {
      type: 'number',
      name: 'limitBackups',
      label: t(`${page}.limitBackups`, {}),
      required: true,
      props: { min: 0, max: 100 },
    },
    {
      type: 'number',
      name: 'limitSchedules',
      label: t(`${page}.limitSchedules`, {}),
      required: true,
      props: { min: 0, max: 100 },
    },
    {
      type: 'divider',
      name: 'allowanceDivider',
      label: t(`${page}.allowance`, {}),
    },
    {
      type: 'number',
      name: 'allowanceCpu',
      label: t(`${page}.allowanceCpu`, {}),
      description: noprofitConnected ? t(`${page}.allowanceNoprofit`, {}) : t(`${page}.allowanceDescription`, {}),
      required: true,
      props: { min: 0 },
    },
    { type: 'size', name: 'allowanceMemory', label: t('common.form.memory', {}), required: true, mode: 'mb', min: 0 },
    { type: 'size', name: 'allowanceDisk', label: t('common.form.disk', {}), required: true, mode: 'mb', min: 0 },
    // plugged.host: paid servers on dedicated plans (docs/features/dedicated.md)
    {
      type: 'text',
      name: 'dedicatedName',
      label: t(`${page}.dedicatedName`, {}),
      description: t(`${page}.dedicatedNameDescription`, {}),
    },
    {
      type: 'divider',
      name: 'catalogDivider',
      label: t(`${page}.catalog`, {}),
    },
    {
      type: 'custom',
      name: 'catalog',
      colSpan: 'full',
      render: () => <GameCatalogField form={form} />,
    },
  ];
}
