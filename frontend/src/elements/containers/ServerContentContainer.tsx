import { faCancel } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Text, TitleOrder } from '@mantine/core';
import { Dispatch, ReactNode, SetStateAction, useContext, useEffect, useMemo, useState } from 'react';
import { ContainerRegistry, makeComponentHookable } from 'shared';
import { useShallow } from 'zustand/react/shallow';
import cancelTransfer from '@/api/admin/servers/cancelTransfer.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import cancelServerInstall from '@/api/server/settings/cancelServerInstall.ts';
import cancelServerTransfer from '@/api/server/transfer/cancelServerTransfer.ts'; // plugged.host
import { AdTools } from '@/elements/ads/AdPlacements.tsx'; // plugged.host
import Button from '@/elements/buttons/Button.tsx';
import DismissibleAnnouncementAlert from '@/elements/DismissibleAnnouncementAlert.tsx';
import Notification from '@/elements/feedback/Notification.tsx';
import Progress from '@/elements/feedback/Progress.tsx';
import InstallStuck from '@/elements/InstallStuck.tsx'; // plugged.host
import Tooltip from '@/elements/overlays/Tooltip.tsx';
import TransferStrip, { useTransferStrip } from '@/elements/TransferStrip.tsx'; // plugged.host
import { bytesProgressString } from '@/lib/format/size.ts';
import { useAdminCan, useServerCan } from '@/plugins/usePermissions.ts'; // plugged.host
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useCurrentWindow } from '@/providers/CurrentWindowProvider.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useServerStore } from '@/stores/server.ts';
import { ServerCan } from '../Can.tsx'; // plugged.host: AdminCan replaced by useAdminCan below
import ExtensionSlot from '../ExtensionSlot.tsx';
import EstimatedTimeArrival from '../time/EstimatedTimeArrival.tsx';
import ContentContainer from './ContentContainer.tsx';
import ContentContainerHeader from './ContentContainerHeader.tsx';

import { ServerSections } from './serverSections.ts'; // plugged.host

export interface Props {
  title: string;
  subtitle?: string;
  hideTitleComponent?: boolean;
  titleOrder?: TitleOrder;
  search?: string;
  setSearch?: Dispatch<SetStateAction<string>>;
  contentRight?: ReactNode;
  registry?: ContainerRegistry<Props>;
  children: ReactNode;
  fullscreen?: boolean;
}

function ServerContentContainer(props: Props) {
  const sections = useContext(ServerSections); // plugged.host
  const modifiedProps = useMemo(() => {
    let currentProps = props;

    if (props.registry) {
      for (const interceptor of props.registry.propsInterceptors) {
        currentProps = interceptor(currentProps);
      }
    }

    return currentProps;
  }, [props]);

  const {
    title,
    subtitle,
    hideTitleComponent = false,
    titleOrder = 1,
    search,
    setSearch,
    contentRight,
    registry,
    children,
    fullscreen = false,
  } = modifiedProps;

  const { t, tItem } = useTranslations();
  const {
    server,
    serverAnnouncements,
    updateServer,
    pendingRestart,
    backupRestoreProgress,
    transferProgressArchive,
    backupRestoreTotal,
    transferProgressTotal,
    transferProgressFiles,
    backupRestoreFiles,
    installProgress,
  } = useServerStore(
    useShallow((state) => ({
      server: state.server,
      serverAnnouncements: state.serverAnnouncements,
      updateServer: state.updateServer,
      pendingRestart: state.pendingRestart,
      backupRestoreProgress: state.backupRestoreProgress,
      transferProgressArchive: state.transferProgressArchive,
      backupRestoreTotal: state.backupRestoreTotal,
      transferProgressTotal: state.transferProgressTotal,
      transferProgressFiles: state.transferProgressFiles,
      backupRestoreFiles: state.backupRestoreFiles,
      installProgress: state.installProgress,
    })),
  );
  const { user } = useAuth();
  // plugged.host: players may cancel their own move (docs/features/transfers.md)
  const canAdminTransfer = useAdminCan('servers.transfer');
  const canPlayerTransfer = useServerCan('settings.transfer');
  const transferStrip = useTransferStrip(); // plugged.host: the Pelican panel's strip (elements/TransferStrip.tsx)
  const { id } = useCurrentWindow();
  const { addToast } = useToast();

  const [abortLoading, setAbortLoading] = useState<'install' | 'transfer' | null>(null);

  useEffect(() => {
    if (!server?.status && abortLoading === 'install') {
      addToast(t('pages.server.console.toast.installCancelled', {}), 'success');
      setAbortLoading(null);
    }
  }, [abortLoading, server?.status]);

  const doAbortInstall = () => {
    setAbortLoading('install');

    cancelServerInstall(server.uuid)
      .then((instantCancel) => {
        if (instantCancel) {
          updateServer({ status: null });
        }
      })
      .catch((err) => {
        addToast(httpErrorToHuman(err), 'error');
        setAbortLoading(null);
      });
  };

  const doAbortTransfer = () => {
    setAbortLoading('transfer');

    (canAdminTransfer ? cancelTransfer(server.uuid) : cancelServerTransfer(server.uuid)) // plugged.host
      .then(() => {
        addToast(t('pages.server.console.toast.transferCancelled', {}), 'success');
        setAbortLoading(null);
        updateServer({ isTransferring: false });
      })
      .catch((err) => {
        addToast(httpErrorToHuman(err), 'error');
        setAbortLoading(null);
      });
  };

  return (
    <ContentContainer title={`${title} | ${server.name}`}>
      {!id &&
        serverAnnouncements.map((announcement) => (
          <DismissibleAnnouncementAlert key={announcement.uuid} announcement={announcement} />
        ))}

      {/* plugged.host: the Pelican panel's transfer strip; upstream's banner only for a move it does not cover */}
      {!fullscreen && !id && transferStrip.status && <TransferStrip status={transferStrip.status} />}

      {fullscreen || id ? null : server.isTransferring && !transferStrip.covered ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout'>
            <div className='flex flex-col md:flex-row items-center gap-2'>
              <div className='flex flex-col w-full gap-2 md:gap-0'>
                <span className='flex flex-col md:flex-row md:items-center gap-1'>
                  {t('pages.server.console.notification.transferring', {})}
                  <EstimatedTimeArrival progress={transferProgressArchive} total={transferProgressTotal} />
                </span>

                <Tooltip
                  label={`${bytesProgressString(transferProgressArchive, transferProgressTotal)} · ${tItem('file', transferProgressFiles)}`}
                  innerClassName='w-full'
                >
                  <Progress
                    indeterminate={!transferProgressTotal}
                    value={(transferProgressArchive / transferProgressTotal) * 100}
                  />
                </Tooltip>
              </div>

              {(canAdminTransfer || canPlayerTransfer) && ( // plugged.host: or the player's own move
                <Button
                  className='min-w-fit'
                  leftSection={<FontAwesomeIcon icon={faCancel} />}
                  variant='subtle'
                  loading={abortLoading === 'transfer'}
                  onClick={doAbortTransfer}
                >
                  {t('common.button.cancel', {})}
                </Button>
              )}
            </div>
          </Notification>
        </div>
      ) : server.isSuspended ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout' color='red'>
            {user?.admin
              ? t('pages.server.console.notification.suspendedAdmin', {})
              : t('pages.server.console.notification.suspended', {})}
          </Notification>
        </div>
      ) : server.status === 'restoring_backup' ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout' loading>
            <span className='flex flex-row items-center'>
              {t('pages.server.console.notification.restoringBackup', {})}
              <EstimatedTimeArrival className='ml-1' progress={backupRestoreProgress} total={backupRestoreTotal} />
            </span>

            <Tooltip
              label={`${bytesProgressString(backupRestoreProgress, backupRestoreTotal)} · ${tItem('file', backupRestoreFiles)}`}
              innerClassName='w-full'
            >
              <Progress
                indeterminate={!backupRestoreTotal}
                value={(backupRestoreProgress / backupRestoreTotal) * 100}
              />
            </Tooltip>
          </Notification>
        </div>
      ) : server.status === 'installing' ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout' loading>
            <div className='flex flex-row items-center justify-between'>
              <span className='flex flex-col md:flex-row md:items-center gap-1'>
                {t('pages.server.console.notification.installing', {})}
                {installProgress?.label ? (
                  <Text size='sm' c='dimmed'>
                    {installProgress.label}
                  </Text>
                ) : null}
              </span>

              <ServerCan action='settings.cancel-install'>
                <Button
                  className='ml-4 min-w-fit'
                  leftSection={<FontAwesomeIcon icon={faCancel} />}
                  variant='subtle'
                  loading={abortLoading === 'install'}
                  onClick={doAbortInstall}
                >
                  {t('common.button.cancel', {})}
                </Button>
              </ServerCan>
            </div>

            {installProgress === null ? null : installProgress.total === 100 ? (
              <Progress value={installProgress.progress} />
            ) : (
              <Tooltip
                label={bytesProgressString(installProgress.progress, installProgress.total)}
                innerClassName='w-full'
              >
                <Progress value={(installProgress.progress / installProgress.total) * 100} />
              </Tooltip>
            )}

            {/* plugged.host: docs/features/server-settings.md#stuck-installs */}
            <InstallStuck />
          </Notification>
        </div>
      ) : server.nodeMaintenanceEnabled ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout' color='yellow'>
            {t('pages.server.console.notification.nodeMaintenance', {})}
          </Notification>
        </div>
      ) : pendingRestart ? (
        <div className='theme-main theme-main-banner'>
          <Notification className='theme-callout' color='yellow'>
            {t('pages.server.console.notification.pendingRestart', {})}
          </Notification>
        </div>
      ) : null}

      {/* plugged.host: the Pelican panel's page column (".theme-main" in app.css) */}
      <div className={fullscreen || id ? 'mb-4' : 'theme-main'}>
        <ExtensionSlot components={registry?.prependedComponents ?? []} name='prepended' props={modifiedProps} />
        <ContentContainerHeader
          title={title}
          subtitle={subtitle}
          hideTitleComponent={hideTitleComponent}
          titleOrder={titleOrder}
          search={search}
          setSearch={setSearch}
          contentRight={contentRight}
          hoistToNavbar={!fullscreen}
        />
        {sections} {/* plugged.host: same padded column as the heading and page body */}
        {!fullscreen && <AdTools />} {/* plugged.host: docs/features/ads.md */}
        <ExtensionSlot
          components={registry?.prependedContentComponents ?? []}
          name='prepended-content'
          props={modifiedProps}
        />
        {children}
        <ExtensionSlot
          components={registry?.appendedContentComponents ?? []}
          name='appended-content'
          props={modifiedProps}
        />
      </div>
    </ContentContainer>
  );
}

export default makeComponentHookable(ServerContentContainer) as typeof ServerContentContainer;
