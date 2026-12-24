// plugged.host: one catalog row, installed with one click or a chosen version (docs/features/minecraft.md)
import { faArrowUpRightFromSquare, faBolt, faDownload, faList } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { httpErrorToHuman } from '@/api/axios.ts';
import getBalance from '@/api/me/economy/getBalance.ts';
import installContent from '@/api/server/minecraft/installContent.ts';
import ActionIcon from '@/elements/buttons/ActionIcon.tsx';
import Badge from '@/elements/data-display/Badge.tsx';
import { TableData, TableRow } from '@/elements/data-display/Table.tsx';
import UpgradePrompt from '@/elements/economy/UpgradePrompt.tsx'; // plugged.host
import Tooltip from '@/elements/overlays/Tooltip.tsx';
import { intlLocale } from '@/lib/languages.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { minecraftProjectSchema } from '@/lib/schemas/server/minecraft.ts';
import { useServerCan } from '@/plugins/usePermissions.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useServerStore } from '@/stores/server.ts';
import ContentIcon from './ContentIcon.tsx';
import InstallVersionModal from './InstallVersionModal.tsx';
import { minecraftSourceLabels } from './labels.ts';
import ModpackModal from './ModpackModal.tsx';
import { useInstalledToast } from './useInstalledToast.ts';

export interface ProjectColumns {
  author: boolean;
  categories: boolean;
}

interface Props {
  project: z.infer<typeof minecraftProjectSchema>;
  columns: ProjectColumns;
  gameVersion: string | null;
  installed: boolean;
  // a modpack cannot be installed now (the server runs, or a pack is being installed)
  modpackBlocked: 'running' | 'busy' | null;
  onInstalled: () => void;
  onModpackStarted: () => void;
}

export default function ProjectRow({
  project,
  columns,
  gameVersion,
  installed,
  modpackBlocked,
  onInstalled,
  onModpackStarted,
}: Props) {
  const { t, language } = useTranslations();
  const { addToast } = useToast();
  const server = useServerStore((state) => state.server);
  const canManage = useServerCan('minecraft.content');
  const canModpack = useServerCan(['minecraft.content', 'settings.software'], false);
  const installedToast = useInstalledToast();
  // plugged.host: the owner's central plan may leave one-click installs out (docs/features/central-plans.md)
  const { data: balance } = useQuery({ queryKey: queryKeys.user.balance(), queryFn: getBalance });
  const planLocked = server.isOwner && !!balance?.centralPlan && !balance.centralPlan.features.pluginInstalls;

  const [installing, setInstalling] = useState(false);
  const [open, setOpen] = useState(false);
  const base = 'pages.server.minecraft.content.browse';
  const modpack = project.kind === 'modpack';

  const quickInstall = () => {
    setInstalling(true);

    installContent(server.uuid, { source: project.source, project: project.id })
      .then((result) => {
        installedToast(result);
        onInstalled();
      })
      .catch((error) => addToast(httpErrorToHuman(error), 'error'))
      .finally(() => setInstalling(false));
  };

  return (
    <TableRow>
      <TableData>
        <ContentIcon icon={project.icon} kind={project.kind} />
      </TableData>

      <TableData className='theme-catalog-project'>
        <span className='theme-catalog-title'>{project.title}</span>
        {project.description && <span className='theme-catalog-description'>{project.description}</span>}
      </TableData>

      {columns.author && <TableData>{project.author}</TableData>}

      <TableData>{project.downloads.toLocaleString(intlLocale(language))}</TableData>

      {columns.categories && (
        <TableData>
          <div className='theme-catalog-categories'>
            {project.categories.slice(0, 3).map((category) => (
              <Badge key={category} color='gray' size='sm'>
                {category}
              </Badge>
            ))}
            {project.categories.length > 3 && (
              <span className='theme-catalog-more'>
                {t(`${base}.table.more`, { count: project.categories.length - 3 })}
              </span>
            )}
          </div>
        </TableData>
      )}

      <TableData>
        {installed ? (
          <Badge color='green' size='sm'>
            {t(`${base}.badge.installed`, {})}
          </Badge>
        ) : planLocked ? (
          <Tooltip label={t(`${base}.planHint`, {})}>
            <Badge color='blue' size='sm'>
              {t(`${base}.badge.plan`, {})}
            </Badge>
          </Tooltip>
        ) : !project.installable ? (
          <Tooltip label={t(`${base}.externalHint`, {})}>
            <Badge color='gray' size='sm'>
              {t(`${base}.badge.external`, {})}
            </Badge>
          </Tooltip>
        ) : null}
      </TableData>

      <TableData>
        <div className='theme-catalog-actions'>
          {planLocked
            ? project.installable && !installed && <UpgradePrompt source='plugins' />
            : modpack
              ? canModpack && (
                  <>
                    {project.installable && (
                      <ModpackModal
                        project={project}
                        opened={open}
                        onClose={() => setOpen(false)}
                        onStarted={onModpackStarted}
                      />
                    )}
                    <Tooltip
                      label={
                        modpackBlocked === 'running'
                          ? t('pages.server.minecraft.modpacks.running', {})
                          : t('common.button.install', {})
                      }
                    >
                      <ActionIcon
                        size='input-sm'
                        variant='subtle'
                        color={modpackBlocked === null ? 'blue' : 'gray'}
                        aria-label={t('common.button.install', {})}
                        disabled={!project.installable || modpackBlocked !== null}
                        onClick={() => setOpen(true)}
                      >
                        <FontAwesomeIcon icon={faDownload} />
                      </ActionIcon>
                    </Tooltip>
                  </>
                )
              : canManage && (
                  <>
                    {project.installable && (
                      <InstallVersionModal
                        project={project}
                        gameVersion={gameVersion}
                        opened={open}
                        onClose={() => setOpen(false)}
                        onInstalled={onInstalled}
                      />
                    )}
                    <Tooltip label={t(`${base}.button.quickInstall`, {})}>
                      <ActionIcon
                        size='input-sm'
                        variant='subtle'
                        color='blue'
                        aria-label={t(`${base}.button.quickInstall`, {})}
                        loading={installing}
                        disabled={!project.installable}
                        onClick={quickInstall}
                      >
                        <FontAwesomeIcon icon={faBolt} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label={t(`${base}.button.versions`, {})}>
                      <ActionIcon
                        size='input-sm'
                        variant='subtle'
                        color='gray'
                        aria-label={t(`${base}.button.versions`, {})}
                        disabled={!project.installable}
                        onClick={() => setOpen(true)}
                      >
                        <FontAwesomeIcon icon={faList} />
                      </ActionIcon>
                    </Tooltip>
                  </>
                )}
          <Tooltip
            label={t('pages.server.minecraft.content.button.view', { source: minecraftSourceLabels[project.source] })}
          >
            <ActionIcon
              size='input-sm'
              variant='subtle'
              color='gray'
              aria-label={t('pages.server.minecraft.content.button.view', {
                source: minecraftSourceLabels[project.source],
              })}
              onClick={() => window.open(project.url, '_blank', 'noopener,noreferrer')}
            >
              <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
            </ActionIcon>
          </Tooltip>
        </div>
      </TableData>
    </TableRow>
  );
}
