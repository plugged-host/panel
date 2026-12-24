// plugged.host: the console's stat blocks as the Pelican panel has them (its ServerOverview widget): Name, Status, Address, CPU, Memory and Disk on a line each, over the terminal; replaces upstream's ServerDetails there
import { useState } from 'react';
import { axiosInstance } from '@/api/axios.ts';
import Button from '@/elements/buttons/Button.tsx';
import CopyOnClick from '@/elements/CopyOnClick.tsx';
import ExtensionSlot from '@/elements/ExtensionSlot.tsx';
import UpgradePrompt from '@/elements/economy/UpgradePrompt.tsx'; // plugged.host
import { Modal, ModalFooter } from '@/elements/modals/Modal.tsx';
import RedactedText from '@/elements/typography/RedactedText.tsx';
import { formatAllocation } from '@/lib/domain/server.ts';
import { serverCondition } from '@/lib/domain/serverCondition.ts';
import { formatNumber, formatUptimeShort } from '@/lib/format/serverUsage.ts';
import { bytesToString, mbToBytes } from '@/lib/format/size.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useServerStore } from '@/stores/server.ts';
import { useServerStatsPending } from './useServerStatsPending.ts';

// what a value shows while it is not known yet, and a limit the server does not have
const UNKNOWN = '—';
const UNLIMITED = '∞';

function OverviewBlock({
  label,
  value,
  copy,
  redact = false,
  action,
}: {
  label: string;
  value: string;
  copy?: string;
  redact?: boolean;
  action?: React.ReactNode;
}) {
  const row = (
    <>
      <span className='theme-console-stat-label'>{label}</span>{' '}
      <span className='theme-console-stat-value'>{redact ? <RedactedText value={value} /> : value}</span>
    </>
  );

  return (
    <div className='theme-console-stat'>
      <div className='flex items-center gap-2 min-w-0'>
        {copy ? (
          <CopyOnClick content={copy} className='theme-console-stat-row flex-1 min-w-0'>
            {row}
          </CopyOnClick>
        ) : (
          <span className='theme-console-stat-row flex-1 min-w-0'>{row}</span>
        )}
        {action}
      </div>
    </div>
  );
}

export default function ServerOverview() {
  const { t } = useTranslations();
  const server = useServerStore((state) => state.server);
  const stats = useServerStore((state) => state.stats);
  const state = useServerStore((state) => state.state);
  const statsPending = useServerStatsPending();
  const [connectOpen, setConnectOpen] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [directEndpoint, setDirectEndpoint] = useState<string | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);

  const openConnect = async () => {
    setConnectOpen(true);
    setConnectLoading(true);
    setDirectError(null);
    try {
      const { data } = await axiosInstance.get<{ state: string; endpoint: string | null }>(
        `/api/client/servers/${server.uuid}/atlas-endpoint`,
      );
      setDirectEndpoint(data.endpoint);
    } catch {
      setDirectEndpoint(null);
      setDirectError('Could not load the live direct address right now.');
    } finally {
      setConnectLoading(false);
    }
  };

  // an installing server's container runs, so its usage counts (as upstream's ServerDetails has it)
  const offline = !statsPending && state === 'offline' && server.status !== 'installing';
  const p = 'pages.server.console.details';

  const condition = serverCondition(server, statsPending ? null : state);
  const uptime = stats?.uptime ?? 0;
  const status =
    condition.label === null
      ? UNKNOWN
      : condition.live && !offline && uptime > 0
        ? t(`${p}.statusUptime`, { state: condition.label, uptime: formatUptimeShort(uptime) })
        : condition.label;

  const isAtlas = server.platform === 'atlas';
  const atlasSubdomain = isAtlas && !!server.allocation?.ipAlias;
  const address = server.allocation
    ? formatAllocation(server.allocation, server.egg.separatePort || atlasSubdomain)
    : null;

  const percent = (value: number) => `${formatNumber(value)} %`;
  const cpuLimit =
    server.limits.cpu === 0
      ? UNLIMITED
      : server.limits.burstCpu > 0 // burst cores above the paid CPU
        ? t('common.stat.cpuWithBurst', { base: percent(server.limits.cpu), burst: percent(server.limits.burstCpu) })
        : percent(server.limits.cpu);
  const memoryLimit = server.limits.memory > 0 ? bytesToString(mbToBytes(server.limits.memory)) : UNLIMITED;
  const diskLimit = server.limits.disk > 0 ? bytesToString(mbToBytes(server.limits.disk)) : UNLIMITED;

  // CPU and memory say Offline when the server is, as Pelican's console does; the disk keeps its size
  const usage = (value: (s: NonNullable<typeof stats>) => string, limit: string) =>
    offline
      ? t('common.enum.serverState.offline', {})
      : `${stats && !statsPending ? value(stats) : UNKNOWN} / ${limit}`;

  return (
    <div className='theme-console-overview'>
      {server.isOwner &&
        !offline &&
        !statsPending &&
        stats &&
        server.limits.cpu > 0 &&
        stats.cpuAbsolute >= server.limits.cpu + server.limits.burstCpu && <UpgradePrompt source='cpu' />}
      <div className='theme-console-stats'>
        <OverviewBlock label={t(`${p}.name`, {})} value={server.name} copy={server.name} />
        <OverviewBlock label={t(`${p}.status`, {})} value={status} />
        <OverviewBlock
          label={t(`${p}.address`, {})}
          value={address ?? t('common.none', {})}
          copy={address ?? undefined}
          redact={!!address}
          action={
            isAtlas ? (
              <Button size='compact-xs' variant='light' onClick={openConnect} className='shrink-0'>
                Connect
              </Button>
            ) : undefined
          }
        />
        {server.egg.separatePort && !atlasSubdomain && server.allocation && (
          <OverviewBlock
            label={t(`${p}.port`, {})}
            value={server.allocation.port.toString()}
            copy={server.allocation.port.toString()}
          />
        )}
        <OverviewBlock label={t(`${p}.cpu`, {})} value={usage((s) => percent(s.cpuAbsolute), cpuLimit)} />
        <OverviewBlock label={t(`${p}.memory`, {})} value={usage((s) => bytesToString(s.memoryBytes), memoryLimit)} />
        <OverviewBlock
          label={t(`${p}.disk`, {})}
          value={`${stats && stats.diskBytes > 0 ? bytesToString(stats.diskBytes) : UNKNOWN} / ${diskLimit}`}
        />
        <ExtensionSlot
          components={window.extensionContext.extensionRegistry.pages.server.console.statCards}
          name='console-stat-card'
        />
      </div>
      {isAtlas && (
        <Modal opened={connectOpen} onClose={() => setConnectOpen(false)} title='Connect'>
          <div className='space-y-4'>
            {atlasSubdomain && address && (
              <div className='space-y-1'>
                <div className='text-xs font-medium text-neutral-400'>Subdomain</div>
                <CopyOnClick
                  content={address}
                  className='block rounded-lg bg-neutral-900 px-3 py-2 font-mono text-sm text-white'
                >
                  {address}
                </CopyOnClick>
              </div>
            )}
            <div className='space-y-1'>
              <div className='text-xs font-medium text-neutral-400'>Direct address</div>
              {connectLoading ? (
                <div className='rounded-lg bg-neutral-900 px-3 py-2 text-sm text-neutral-400'>Loading…</div>
              ) : directEndpoint ? (
                <CopyOnClick
                  content={directEndpoint}
                  className='block rounded-lg bg-neutral-900 px-3 py-2 font-mono text-sm text-white'
                >
                  {directEndpoint}
                </CopyOnClick>
              ) : (
                <div className='rounded-lg bg-neutral-900 px-3 py-2 text-sm text-neutral-400'>
                  {directError ?? 'Server is offline — start it to get a live direct address.'}
                </div>
              )}
            </div>
            <p className='text-xs text-neutral-400'>
              After a restart the direct port changes. Your subdomain updates automatically within about 60 seconds; use
              the direct address if you need to join right away.
            </p>
          </div>
          <ModalFooter>
            <Button variant='default' onClick={() => setConnectOpen(false)}>
              Close
            </Button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
}
