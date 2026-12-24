// plugged.host: a player creating a server, laid out like the Pelican panel's create page: Details,
// Game, Location, Resources, the EULA for Minecraft, then the deploy row (docs/features/create-server.md).
// While Paid is on sale, Free or Paid (dedicated) comes first; Paid (`?paid=1`) shows the same page with
// the dedicated locations and a priced size (PaidBuilder.tsx, docs/features/dedicated.md)
import { faArrowUpRightFromSquare, faCircleInfo, faDiceFive, faGamepad } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Badge, Loader, Button as MantineButton, Select, Tabs } from '@mantine/core';
import { useDebouncedValue, useHotkeys } from '@mantine/hooks';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { httpErrorToHuman } from '@/api/axios.ts';
import getBalance from '@/api/me/economy/getBalance.ts';
import getStore from '@/api/me/economy/getStore.ts'; // plugged.host
import createServer, { getPendingEdgeCreate } from '@/api/server/createServer.ts';
import getDedicatedOptions from '@/api/server/getDedicatedOptions.ts';
import getServerCreateOptions from '@/api/server/getServerCreateOptions.ts';
import { AdPageSlot } from '@/elements/ads/AdPlacements.tsx';
import ActionIcon from '@/elements/buttons/ActionIcon.tsx';
import Button from '@/elements/buttons/Button.tsx';
import AccountContentContainer from '@/elements/containers/AccountContentContainer.tsx';
import TitleCard from '@/elements/data-display/TitleCard.tsx';
import UpgradePrompt from '@/elements/economy/UpgradePrompt.tsx'; // plugged.host
import Checkbox from '@/elements/input/Checkbox.tsx';
import Choice from '@/elements/input/Choice.tsx';
import NumberInput from '@/elements/input/NumberInput.tsx';
import TextInput from '@/elements/input/TextInput.tsx';
import Tooltip from '@/elements/overlays/Tooltip.tsx';
import ResourceView from '@/elements/ResourceView.tsx';
import Text from '@/elements/typography/Text.tsx';
import { bytesToString, mbToBytes } from '@/lib/format/size.ts';
import { formatDateTime } from '@/lib/format/time.ts';
import { closestLocation, sortByPing, useLocationPings } from '@/lib/locationPing.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { randomWord } from '@/lib/randomWord.ts';
import { serverCreateLocationSchema, serverCreateOptionsSchema } from '@/lib/schemas/server/create.ts';
import { standingLevelKey } from '@/lib/standing.ts';
import PaidBuilder from '@/pages/dashboard/dedicated/PaidBuilder.tsx';
import usePaidOffer from '@/pages/dashboard/dedicated/usePaidOffer.ts';
import { SETUP_PATH } from '@/pages/server/minecraft/setup/useMinecraftSetup.ts';
import { useResource } from '@/plugins/resource/useResource.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import { useUserStore } from '@/stores/user.ts'; // plugged.host
import Signal from './Signal.tsx';

type Options = z.infer<typeof serverCreateOptionsSchema>;
type Location = z.infer<typeof serverCreateLocationSchema>;
type Plan = Options['plans'][number];
type Standing = NonNullable<Options['standing']>;
type DiscordGate = NonNullable<Options['discordGate']>;
type Amount = number | '';
type Resource = 'cpu' | 'memory' | 'disk';

const page = 'pages.account.createServer';

/** The longest name, the Pelican panel's (NAME_MAX in shared/src/server_creation.rs). */
const NAME_MAX = 191;

const FORGESTORE_REF_URL = 'https://forgestore.net/ref/BBE4A061';

/** A location's tier: its pill with the uptime behind the (i), then what opens it or that every plan has it. */
function TierRow({ location }: { location: Location }) {
  const { t } = useTranslations();
  const economy = useGlobalStore((state) => state.settings.economy);
  const tier = location.tier || 'free';

  const pill =
    tier === 'free'
      ? t(`${page}.tiers.free`, {})
      : tier === 'plus'
        ? economy?.plusName || tier
        : tier === 'premium'
          ? t(`${page}.tiers.premium`, {})
          : tier;
  const uptime = tier === 'free' || tier === 'plus' || tier === 'premium' ? t(`${page}.uptime.${tier}`, {}) : null;
  // Plus opens the plus locations, PlusPlus the premium ones (shared/src/economy.rs); with a
  // central plan, Pro and Max do (docs/features/central-plans.md)
  const { data: balance } = useQuery({ queryKey: queryKeys.user.balance(), queryFn: getBalance });
  const central = !!balance?.centralPlan;
  const membership = tier === 'plus' ? economy?.plusName : tier === 'premium' ? economy?.plusplusName : null;

  return (
    <span className='theme-choice-tier'>
      <span className='theme-choice-badge'>
        {pill}
        {uptime && (
          <Tooltip label={uptime}>
            <span className='theme-choice-badge-info' role='img' aria-label={uptime}>
              <FontAwesomeIcon icon={faCircleInfo} />
            </span>
          </Tooltip>
        )}
      </span>
      {!location.unlocked && membership && !central && economy?.membershipEnabled ? (
        <Link to='/account/membership' className='theme-choice-unlock'>
          {t(`${page}.getTier`, { name: membership })}
        </Link>
      ) : tier === 'free' ? (
        <span className='theme-choice-note'>{t(`${page}.freeTier`, {})}</span>
      ) : null}
    </span>
  );
}

/** What is left of one resource, `null` where the allowance puts no limit on it. */
function left(limit: number, used: number): number | null {
  return limit > 0 ? Math.max(0, limit - used) : null;
}

function isAmount(value: Amount): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

type ServerKind = 'always-online' | 'on-demand' | 'paid';

/** Always Online (Core & Edge), On Demand (Atlas), or Paid (dedicated). */
function KindPicker({
  kind,
  atlasEnabled,
  onPick,
}: {
  kind: ServerKind;
  atlasEnabled: boolean;
  onPick: (next: ServerKind) => void;
}) {
  const { t } = useTranslations();
  const offer = usePaidOffer();
  const count = 1 + (atlasEnabled ? 1 : 0) + (offer.offered ? 1 : 0);

  return (
    <TitleCard title={t(`${page}.kind.title`, {})}>
      <div
        className={
          count >= 3
            ? 'theme-choice-grid theme-choice-grid-3'
            : count === 2
              ? 'theme-choice-grid grid-cols-1 sm:grid-cols-2'
              : 'theme-choice-grid grid-cols-1'
        }
      >
        <Choice radio selected={kind === 'always-online'} onSelect={() => onPick('always-online')}>
          <span className='theme-choice-title'>Always Online</span>
          <span className='theme-choice-text'>
            24/7 Core and auto-scaling Edge locations with full TCP/UDP support.
          </span>
        </Choice>
        {atlasEnabled && (
          <Choice radio selected={kind === 'on-demand'} onSelect={() => onPick('on-demand')}>
            <span className='theme-choice-title'>On Demand</span>
            <span className='theme-choice-text'>
              Atlas — best performance, not 24/7. TCP only (3 ports), no Bedrock or Geyser, free first subdomain.
            </span>
          </Choice>
        )}
        {offer.offered && (
          <Choice radio selected={kind === 'paid'} onSelect={() => onPick('paid')}>
            <span className='theme-choice-title'>{t(`${page}.kind.paid`, { name: offer.name })}</span>
            <span className='theme-choice-text'>{t('pages.account.dedicated.upsell.card', {})}</span>
            {offer.from && (
              <span className='theme-choice-meta'>
                {t('pages.account.dedicated.upsell.from', { price: offer.from })}
              </span>
            )}
          </Choice>
        )}
      </div>
    </TitleCard>
  );
}

/** The page with Paid picked: the dedicated locations and prices, then PaidBuilder. */
function PaidCreate({ kindPicker }: { kindPicker: ReactNode }) {
  const { t } = useTranslations();
  const name = useGlobalStore((state) => state.settings.games?.dedicatedName) || 'Paid';
  const resource = useResource({
    queryKey: queryKeys.user.servers.dedicated(),
    queryFn: getDedicatedOptions,
  });

  return (
    <AccountContentContainer title={t(`${page}.title`, {})} subtitle={t(`${page}.subtitle`, {})}>
      <ResourceView resource={resource}>
        {({ pricing, locations, selfService }) =>
          pricing ? (
            <PaidBuilder
              kindPicker={kindPicker}
              pricing={pricing}
              locations={locations}
              selfService={selfService}
              productName={name}
            />
          ) : (
            <div className='theme-create-page'>
              {kindPicker}
              <Text c='dimmed'>{t('pages.account.dedicated.empty', {})}</Text>
            </div>
          )
        }
      </ResourceView>
    </AccountContentContainer>
  );
}

/**
 * Why the account cannot create free servers for now: its standing (docs/features/standing.md).
 * Paid servers are not limited by it, so the Free or Paid choice stays.
 */
function StandingNotice({ standing, kindPicker }: { standing: Standing; kindPicker: ReactNode }) {
  const { t } = useTranslations();
  const levelKey = standingLevelKey(standing.level);
  const level = levelKey ? t(levelKey, {}) : standing.level;

  return (
    <div className='flex flex-col gap-6'>
      {kindPicker}
      <div className='flex flex-col items-start gap-4'>
        <Text c='dimmed'>
          {standing.createBlockedUntil
            ? t(`${page}.standing.blockedUntil`, { level, date: formatDateTime(standing.createBlockedUntil) })
            : t(`${page}.standing.blocked`, { level })}
        </Text>
        {/* noprofit.space's standing page, when the standing is noprofit.space's */}
        {standing.url && (
          <MantineButton
            component='a'
            href={standing.url}
            target='_blank'
            rel='noopener noreferrer'
            variant='default'
            fw={600}
          >
            {t(`${page}.standing.view`, {})}
          </MantineButton>
        )}
      </div>
    </div>
  );
}

/**
 * Why the account cannot create a free server: the central service's Discord gate
 * (docs/features/anti-alt.md). Paid servers are not limited by it, so the Free or Paid choice stays.
 */
function DiscordGateNotice({ gate, kindPicker }: { gate: DiscordGate; kindPicker: ReactNode }) {
  const { t } = useTranslations();

  const message =
    gate.reason === 'discord_missing'
      ? t(`${page}.discordGate.missing`, {})
      : gate.reason === 'discord_shared'
        ? t(`${page}.discordGate.shared`, {})
        : gate.reason === 'discord_too_new'
          ? gate.minAgeDays && gate.readyAt
            ? t(`${page}.discordGate.tooNew`, {
                days: gate.minAgeDays,
                date: formatDateTime(gate.readyAt, false, false),
              })
            : gate.minAgeDays
              ? t(`${page}.discordGate.tooNewUndated`, { days: gate.minAgeDays })
              : t(`${page}.discordGate.tooNewPlain`, {})
          : t(`${page}.discordGate.other`, {});

  return (
    <div className='flex flex-col gap-6'>
      {kindPicker}
      <div className='flex flex-col items-start gap-4'>
        <Text c='dimmed'>{message}</Text>
        {gate.linkUrl && (
          <MantineButton
            component='a'
            href={gate.linkUrl}
            target='_blank'
            rel='noopener noreferrer'
            variant='default'
            fw={600}
          >
            {t(`${page}.discordGate.link`, {})}
          </MantineButton>
        )}
      </div>
    </div>
  );
}

function CreateServerForm({
  options,
  kind,
  kindPicker,
}: {
  options: Options;
  kind: 'always-online' | 'on-demand';
  kindPicker: ReactNode;
}) {
  const { t } = useTranslations();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { allowance } = options;
  // plugged.host: the offers where a limit is felt (docs/features/promos.md#offers)
  const offers = useGlobalStore((state) => !!state.settings.ads?.offers);
  const creditsEnabled = useGlobalStore((state) => !!state.settings.economy?.creditsEnabled);
  const remaining = {
    cpu: left(allowance.limit.cpu, allowance.used.cpu),
    memory: left(allowance.limit.memory, allowance.used.memory),
    disk: left(allowance.limit.disk, allowance.used.disk),
  };

  // the first plan that fits fills the resources in; without one, what is left
  const defaultPlan = options.plans.find((plan) => plan.available) ?? null;

  const [name, setName] = useState(() => randomWord());
  const [eggUuid, setEggUuid] = useState(options.games[0]?.eggUuid ?? null);
  const [locationUuid, setLocationUuid] = useState(
    options.locations.find((location) => location.unlocked && location.available)?.uuid ?? null,
  );
  const [planUuid, setPlanUuid] = useState<string | null>(defaultPlan?.uuid ?? null);
  const [amounts, setAmounts] = useState<Record<Resource, Amount>>({
    cpu: defaultPlan?.cpu ?? remaining.cpu ?? '',
    memory: defaultPlan?.memory ?? remaining.memory ?? '',
    disk: defaultPlan?.disk ?? remaining.disk ?? '',
  });
  const [variant, setVariant] = useState<string | null>(null);
  const [eula, setEula] = useState(true);
  const [loading, setLoading] = useState(false);
  const [platformTab, setPlatformTab] = useState<string | null>('all');
  const [subdomain, setSubdomain] = useState('');
  const [subdomainDomainUuid, setSubdomainDomainUuid] = useState<string | null>(options.atlasDomains[0]?.uuid ?? null);
  const [pendingEdge, setPendingEdge] = useState<{
    pendingUuid: string;
    deadline: number;
    message: string;
    error: string | null;
  } | null>(null);

  const pendingId = pendingEdge?.pendingUuid;
  const deadline = pendingEdge?.deadline;
  useEffect(() => {
    if (!pendingId || !deadline) return;
    let cancelled = false;
    let timer: number;
    const poll = async () => {
      if (cancelled) return;
      if (Date.now() >= deadline) {
        navigate('/');
        return;
      }
      try {
        const status = await getPendingEdgeCreate(pendingId);
        if (cancelled) return;
        if (status.state === 'ready' && status.serverUuid) {
          queryClient.invalidateQueries({ queryKey: queryKeys.user.servers.all() });
          navigate(`/server/${status.serverUuid}`);
          return;
        }
        setPendingEdge((prev) =>
          prev
            ? {
                ...prev,
                message: status.message,
                error: status.state === 'failed' ? status.error || status.message : null,
              }
            : null,
        );
        if (status.state === 'failed') {
          setLoading(false);
          return;
        }
      } catch {
        // A transient disconnect must not leave the form polling forever.
      }
      if (!cancelled) timer = window.setTimeout(poll, 3000);
    };
    timer = window.setTimeout(poll, 3000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pendingId, deadline, navigate, queryClient]);

  const { cpu, memory, disk } = amounts;
  const game = options.games.find((option) => option.eggUuid === eggUuid) ?? null;
  // a game whose server setup asks for the software (Minecraft) starts on the first; the others ask here
  const asksSoftware = !!game && !game.setup && game.variants.length > 1;
  const chosenVariant =
    (asksSoftware && game.variants.find((option) => option.value === variant)?.value) ||
    game?.variants[0]?.value ||
    null;

  // the locations again for the chosen size, as the Pelican panel re-checks them: "Full", or no room
  const [sizeKey] = useDebouncedValue(
    isAmount(cpu) && isAmount(memory) && isAmount(disk) ? `${cpu}:${memory}:${disk}` : '',
    500,
  );
  const size = sizeKey ? sizeKey.split(':').map(Number) : null;
  const sizedOptions = useQuery({
    queryKey: queryKeys.user.servers.createOptionsFor(size?.[0] ?? 0, size?.[1] ?? 0, size?.[2] ?? 0),
    queryFn: () => getServerCreateOptions(size ? { cpu: size[0], memory: size[1], disk: size[2] } : undefined),
    enabled: !!size,
    placeholderData: keepPreviousData,
  });
  const allLocations = (size && sizedOptions.data?.locations) || options.locations;
  const locations = allLocations.filter((option) =>
    kind === 'on-demand' ? option.platform === 'atlas' : option.platform !== 'atlas',
  );
  const location = locations.find((option) => option.uuid === locationUuid) ?? null;

  // the visitor's own ping per location (lib/locationPing.ts); until they pick one themselves, the
  // closest location that can take the server is the one selected
  const pings = useLocationPings(locations);
  const [locationPicked, setLocationPicked] = useState(false);
  const closest = locationPicked ? null : closestLocation(locations, pings);
  useEffect(() => {
    if (closest) setLocationUuid(closest);
  }, [closest]);

  // a location that cannot take the server (full, no room for this size, its tier locked) is never
  // the selection: when the chosen one stops fitting, the closest one that fits takes its place
  const selectable = !!location && location.unlocked && location.available;
  useEffect(() => {
    if (selectable) return;
    const fallback =
      closestLocation(locations, pings) ??
      locations.find((option) => option.unlocked && option.available)?.uuid ??
      null;
    setLocationUuid(fallback);
  }, [selectable, locations, pings]);

  const pickPlan = (plan: Plan) => {
    setPlanUuid(plan.uuid);
    setAmounts({ cpu: plan.cpu, memory: plan.memory, disk: plan.disk });
  };

  // editing a value keeps a plan selected only when all three are that plan's
  const setAmount = (resource: Resource, value: number | string) => {
    const next = { ...amounts, [resource]: typeof value === 'number' ? value : '' };

    setAmounts(next);
    setPlanUuid(
      options.plans.find((plan) => plan.cpu === next.cpu && plan.memory === next.memory && plan.disk === next.disk)
        ?.uuid ?? null,
    );
  };

  // why it cannot be deployed yet, in the Pelican panel's order: the allowance, the game, the
  // location, the name, the EULA
  const fits = (limit: number, used: number, value: number) => limit <= 0 || used + value <= limit;
  const tooMany = allowance.maxServers > 0 && allowance.servers >= allowance.maxServers;
  const reason = (() => {
    if (
      !allowance.hasPlan ||
      tooMany ||
      !isAmount(cpu) ||
      !isAmount(memory) ||
      !isAmount(disk) ||
      !fits(allowance.limit.cpu, allowance.used.cpu, cpu) ||
      !fits(allowance.limit.memory, allowance.used.memory, memory) ||
      !fits(allowance.limit.disk, allowance.used.disk, disk)
    ) {
      return t(`${page}.reason.limit`, {});
    }
    if (!game) return t(`${page}.reason.game`, {});
    if (!location || !location.unlocked || !location.available) return t(`${page}.reason.location`, {});
    if (!name.trim() || name.trim().length > NAME_MAX) {
      return t(`${page}.reason.name`, { name: t(`${page}.name`, {}), max: String(NAME_MAX) });
    }
    if (game.eula && !eula) return t(`${page}.eula`, {});

    return null;
  })();

  // plugged.host: the allowance is what stops the deploy (a resource used up, or the size over what
  // is left): one line to the Resource Store, while credits are on. More servers are not for sale.
  const allowanceFull =
    allowance.hasPlan &&
    !tooMany &&
    (Object.values(remaining).some((value) => value !== null && value <= 0) ||
      (isAmount(cpu) &&
        isAmount(memory) &&
        isAmount(disk) &&
        (!fits(allowance.limit.cpu, allowance.used.cpu, cpu) ||
          !fits(allowance.limit.memory, allowance.used.memory, memory) ||
          !fits(allowance.limit.disk, allowance.used.disk, disk))));
  // plugged.host: price the smallest available bundle for each missing resource.
  const isCn = useUserStore((state) => state.isCn);
  const accounts = useGlobalStore((state) => state.settings.noprofit?.accountsUrl);
  const rewards = isCn ? '/account/tokens' : accounts && accounts.replace(/\/$/, '') + '/discord';
  const storeOffer = creditsEnabled && allowanceFull && (offers || !!rewards);
  const showGuide =
    creditsEnabled && allowance.hasPlan && !tooMany && (allowanceFull || options.plans.some((plan) => !plan.available));
  const catalog = useQuery({ queryKey: queryKeys.user.store(), queryFn: getStore, enabled: showGuide });
  const shortage = (size: Record<Resource, Amount>) => {
    const parts: string[] = [];
    let price: number | null = 0;
    for (const key of ['cpu', 'memory', 'disk'] as const) {
      const value = size[key];
      const left = remaining[key];
      if (!isAmount(value) || left === null || value <= left) continue;
      const missing = value - left;
      parts.push(key === 'cpu' ? `${missing}% CPU` : `${missing} MiB ${key === 'memory' ? 'RAM' : 'disk'}`);
      const offer = catalog.data?.catalog
        .find((item) => item.resource === key)
        ?.offers.filter((item) => item.amount >= missing && item.price < 1_000_000_000)
        .sort((a, b) => a.amount - b.amount)[0];
      price = price !== null && offer ? price + offer.price : null;
    }
    if (!parts.length) return null;
    if (price !== null) parts.push(`≈ ${price} ${t('pages.account.store.creditsShort', {})}`);
    return `${t('elements.centralPlan.shortage', {})}: ${parts.join(' · ')}`;
  };

  // Filament's danger notification: the title, then why
  const notifyFailed = (message: ReactNode) =>
    addToast(
      <div>
        <div className='font-semibold'>{t(`${page}.toast.failed`, {})}</div>
        <div>{message}</div>
      </div>,
      'error',
    );

  const submit = () => {
    if (loading) return;
    if (reason || !game || !location || !isAmount(cpu) || !isAmount(memory) || !isAmount(disk)) {
      notifyFailed(reason);
      return;
    }

    setLoading(true);
    createServer({
      name: name.trim(),
      eggUuid: game.eggUuid,
      locationUuid: location.uuid,
      planUuid,
      cpu,
      memory,
      disk,
      variant: chosenVariant,
      eula: game.eula && eula,
      subdomain: location.platform === 'atlas' ? subdomain.trim().toLowerCase() : null,
      subdomainDomainUuid: location.platform === 'atlas' ? subdomainDomainUuid : null,
    })
      .then((result) => {
        if (result.kind === 'pending') {
          setPendingEdge({
            pendingUuid: result.pendingUuid,
            deadline: Date.now() + 13 * 60_000,
            message: 'Preparing your Edge server…',
            error: null,
          });
          return;
        }
        queryClient.invalidateQueries({ queryKey: queryKeys.user.servers.all() });
        // a server that waits for its setup opens on it (docs/features/minecraft.md#setup)
        navigate(`/server/${result.server.uuidShort}${game.setup ? SETUP_PATH : ''}`);
      })
      .catch((error) => {
        // the API's reasons are lower case without a full stop; the notification shows a sentence
        const message = httpErrorToHuman(error);
        notifyFailed(`${message.charAt(0).toUpperCase()}${message.slice(1)}${/[.!?]$/.test(message) ? '' : '.'}`);
        setLoading(false);
      });
  };

  useHotkeys([['mod+S', submit]], []);

  const deploy = t(`${page}.deploy`, {});
  // the footer's summary: the size taken from the plan, and what is left of a plan with limits
  const sizeOf = (values: { cpu: number; memory: number; disk: number }) => ({
    cpu: `${values.cpu}%`,
    // nothing left reads "0 MiB", not "0 Bytes"
    memory: values.memory > 0 ? bytesToString(mbToBytes(values.memory)) : '0 MiB',
    disk: values.disk > 0 ? bytesToString(mbToBytes(values.disk)) : '0 MiB',
  });
  const sized = isAmount(cpu) && isAmount(memory) && isAmount(disk);
  const summary = {
    uses: sized ? t(`${page}.summary.uses`, sizeOf({ cpu, memory, disk })) : null,
    left:
      sized && remaining.cpu !== null && remaining.memory !== null && remaining.disk !== null
        ? t(
            `${page}.summary.left`,
            sizeOf({
              cpu: Math.max(remaining.cpu - cpu, 0),
              memory: Math.max(remaining.memory - memory, 0),
              disk: Math.max(remaining.disk - disk, 0),
            }),
          )
        : null,
  };
  const amountInput = (resource: Resource, suffix: string) => (
    <NumberInput
      label={t(`${page}.${resource}`, {})}
      placeholder=''
      required
      min={1}
      max={remaining[resource] ?? undefined}
      allowDecimal={false}
      allowNegative={false}
      clampBehavior='none'
      hideControls
      rightSection={<span className='theme-input-suffix'>{suffix}</span>}
      value={amounts[resource]}
      onChange={(value) => setAmount(resource, value)}
    />
  );

  if (pendingEdge) {
    return (
      <AccountContentContainer
        title='Preparing your Edge server'
        subtitle='Setting up dedicated capacity in your selected location.'
      >
        <TitleCard title='Edge provisioning in progress'>
          <div className='flex flex-col items-center gap-4 py-8 text-center'>
            {!pendingEdge.error && <Loader size='lg' />}
            <Text size='md' fw={600}>
              {pendingEdge.message}
            </Text>
            {pendingEdge.error ? (
              <>
                <Text size='sm' c='red'>
                  {pendingEdge.error}
                </Text>
                <Button color='blue' onClick={() => setPendingEdge(null)}>
                  Back to Create Server
                </Button>
              </>
            ) : (
              <Link to='/'>{t('pages.account.home.title', {})}</Link>
            )}
          </div>
        </TitleCard>
      </AccountContentContainer>
    );
  }

  return (
    <AccountContentContainer title={t(`${page}.title`, {})} subtitle={t(`${page}.subtitle`, {})}>
      <div className='theme-create-page'>
        {kindPicker}

        <TitleCard title={t(`${page}.details`, {})}>
          <TextInput
            label={t(`${page}.name`, {})}
            placeholder=''
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            maxLength={NAME_MAX}
            required
            rightSectionPointerEvents='all'
            rightSection={
              <Tooltip label={t(`${page}.randomName`, {})}>
                <ActionIcon variant='subtle' color='gray' onClick={() => setName((current) => randomWord(current))}>
                  <FontAwesomeIcon icon={faDiceFive} />
                </ActionIcon>
              </Tooltip>
            }
          />
        </TitleCard>

        <TitleCard title={t(`${page}.game`, {})}>
          <div className='theme-choice-grid theme-choice-grid-4'>
            {options.games.map((option) => (
              <Choice
                key={option.eggUuid}
                centered
                selected={option.eggUuid === eggUuid}
                onSelect={() => {
                  setEggUuid(option.eggUuid);
                  setVariant(null);
                }}
                media={
                  <span className='theme-choice-logo'>
                    {option.icon ? (
                      <img src={option.icon} alt={option.name} loading='lazy' />
                    ) : (
                      <FontAwesomeIcon icon={faGamepad} />
                    )}
                  </span>
                }
              >
                <span className='theme-choice-title'>{option.name}</span>
                {option.description && <span className='theme-choice-text'>{option.description}</span>}
              </Choice>
            ))}
          </div>
        </TitleCard>

        {asksSoftware && (
          <TitleCard title={t(`${page}.software`, {})} description={t(`${page}.softwareDescription`, {})}>
            <div className='theme-choice-grid theme-choice-grid-3'>
              {game.variants.map((option) => (
                <Choice
                  key={option.value}
                  radio
                  selected={option.value === chosenVariant}
                  onSelect={() => setVariant(option.value)}
                >
                  <span className='theme-choice-title'>{option.label}</span>
                </Choice>
              ))}
            </div>
          </TitleCard>
        )}

        <TitleCard title={t(`${page}.location`, {})}>
          {locations.some((item) => !item.unlocked && item.tier === 'plus') && <UpgradePrompt source='locations' />}
          {locations.some((item) => !item.unlocked && item.tier === 'premium') && (
            <UpgradePrompt source='locations' premium />
          )}
          {kind === 'always-online' && (
            <Tabs value={platformTab} onChange={setPlatformTab} className='mb-4'>
              <Tabs.List>
                <Tabs.Tab value='all'>All Always Online</Tabs.Tab>
                <Tabs.Tab value='core'>Core</Tabs.Tab>
                <Tabs.Tab value='edge'>Edge</Tabs.Tab>
              </Tabs.List>
            </Tabs>
          )}

          {locations.length === 0 ? (
            <Text size='sm' c='dimmed'>
              {kind === 'on-demand'
                ? 'No On Demand (Atlas) locations are currently available.'
                : t(`${page}.noLocations`, {})}
            </Text>
          ) : (
            <div className='theme-choice-grid theme-choice-grid-3'>
              {sortByPing(
                locations.filter((option) =>
                  kind === 'on-demand' || platformTab === 'all' ? true : option.platform === platformTab,
                ),
                pings,
                (option) => option.available,
              ).map((option) => {
                const udpBlocked = option.platform === 'atlas' && !!game?.supportsUdp;
                const disabled = !option.available || udpBlocked;

                return (
                  <Choice
                    key={option.uuid}
                    radio
                    locked={!option.unlocked}
                    disabled={disabled}
                    selected={option.uuid === locationUuid && !disabled}
                    onSelect={() => {
                      setLocationUuid(option.uuid);
                      setLocationPicked(true);
                    }}
                    corner={pings[option.uuid] !== undefined ? <Signal ms={pings[option.uuid]} /> : undefined}
                    media={
                      option.flag ? (
                        <span className='theme-choice-flag' aria-hidden>
                          <img src={`/flags/${option.flag}.svg`} alt='' loading='lazy' />
                        </span>
                      ) : undefined
                    }
                  >
                    <span className='theme-choice-title flex items-center gap-2'>
                      {option.name}
                      <Badge
                        size='xs'
                        variant='light'
                        color={option.platform === 'atlas' ? 'violet' : option.platform === 'edge' ? 'cyan' : 'gray'}
                      >
                        {option.platform === 'atlas' ? 'Atlas' : option.platform === 'edge' ? 'Edge' : 'Core'}
                      </Badge>
                    </span>
                    {option.platform === 'atlas' && (
                      <span className='theme-choice-text'>
                        Best performance, not 24/7 · TCP only (3 ports) · Subdomain required
                      </span>
                    )}
                    {udpBlocked && (
                      <span className='theme-choice-text'>This game requires UDP — pick Core or Edge instead.</span>
                    )}
                    {!udpBlocked && option.platform === 'edge' && option.onDemand && (
                      <span className='theme-choice-text'>On-demand capacity (auto-scales)</span>
                    )}
                    {!udpBlocked && !option.available && (
                      <span className='theme-choice-text'>
                        {option.full ? t(`${page}.full`, {}) : t(`${page}.noCapacity`, {})}
                      </span>
                    )}
                    <TierRow location={option} />
                  </Choice>
                );
              })}
            </div>
          )}
        </TitleCard>

        {location?.platform === 'atlas' && (
          <TitleCard
            title='Atlas Subdomain (Free)'
            description='Atlas servers require a subdomain so players stay connected across sessions. Your first subdomain on Atlas is free — no Bedrock or Geyser (UDP unsupported), up to 3 TCP ports.'
          >
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <TextInput
                label='Subdomain name'
                placeholder='my-server'
                required
                value={subdomain}
                onChange={(e) => setSubdomain(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                maxLength={63}
              />
              <Select
                label='Domain'
                required
                value={subdomainDomainUuid}
                onChange={setSubdomainDomainUuid}
                data={options.atlasDomains.map((d) => ({ value: d.uuid, label: d.name }))}
                placeholder='Select a domain'
              />
            </div>
          </TitleCard>
        )}

        <TitleCard title={t(`${page}.resources`, {})} description={t(`${page}.resourcesDescription`, {})}>
          <div className='flex flex-col gap-6'>
            {showGuide && rewards && (
              <div className='flex flex-wrap gap-3 text-sm'>
                <a className='theme-eco-link' href={rewards} target='_blank' rel='noopener'>
                  {t(isCn ? 'elements.centralPlan.exchange' : 'elements.centralPlan.earnCredits', {})}
                </a>
                <Link className='theme-eco-link' to='/account/store'>
                  {t('pages.account.store.title', {})}
                </Link>
              </div>
            )}
            {options.plans.length > 0 && (
              <div className='theme-choice-grid theme-choice-grid-3'>
                {options.plans.map((plan) => (
                  <Choice
                    key={plan.uuid}
                    radio
                    disabled={!plan.available}
                    selected={plan.uuid === planUuid && plan.available}
                    onSelect={() => pickPlan(plan)}
                  >
                    <span className='theme-choice-title'>{plan.name}</span>
                    {(!plan.available || plan.description) && (
                      <span className='theme-choice-text'>
                        {plan.available
                          ? plan.description
                          : (showGuide && shortage(plan)) || t(`${page}.planUnavailable`, {})}
                      </span>
                    )}
                    <span className='theme-choice-meta'>
                      {t(`${page}.planSize`, {
                        cpu: String(plan.cpu),
                        memory: String(plan.memory),
                        disk: String(plan.disk),
                      })}
                    </span>
                  </Choice>
                ))}
              </div>
            )}

            <div className='grid grid-cols-1 gap-6 sm:grid-cols-3'>
              {amountInput('cpu', '%')}
              {amountInput('memory', 'MB')}
              {amountInput('disk', 'MB')}
            </div>
          </div>
        </TitleCard>

        {game?.eula && (
          <TitleCard title={t(`${page}.eula`, {})}>
            <div className='flex flex-col gap-2'>
              <Checkbox
                aria-label={t(`${page}.eula`, {})}
                checked={eula}
                onChange={(e) => setEula(e.currentTarget.checked)}
              />
              <Text size='sm' c='dimmed'>
                {t(`${page}.eulaDescription`, {})}
              </Text>
            </div>
          </TitleCard>
        )}

        {/* plugged.host: one footer row, as switched.cloud's: what the server takes from the plan and what
            is left on the left, the page's one button on the right */}
        <div className='theme-deploy'>
          <div className='theme-deploy-summary'>
            {summary.uses && <span>{summary.uses}</span>}
            {summary.left && <span>{summary.left}</span>}
            {reason && <span className='theme-deploy-reason'>{reason}</span>}
            {storeOffer && <span>{shortage({ cpu, memory, disk })}</span>}
            {storeOffer && (
              <Link to='/account/store' className='theme-eco-link text-sm'>
                {t(`${page}.offers.store`, {})}
              </Link>
            )}
          </div>
          {!isCn && (
            <a href={FORGESTORE_REF_URL} target='_blank' rel='noopener noreferrer' className='theme-partner-cta'>
              <span className='theme-partner-cta-text'>{t(`${page}.partner.text`, {})}</span>
              <span className='theme-partner-cta-row'>
                <span className='theme-partner-cta-badge'>{t(`${page}.partner.badge`, {})}</span>
                <span className='theme-partner-cta-link'>
                  {t(`${page}.partner.cta`, {})}
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} className='theme-partner-cta-icon' />
                </span>
              </span>
            </a>
          )}
          <Tooltip label={reason} disabled={!reason}>
            <span>
              <Button
                disabled={!!reason}
                leftSection={loading ? <Loader size={16} color='currentColor' /> : undefined}
                onClick={submit}
              >
                {loading ? t(`${page}.deploying`, {}) : deploy}
              </Button>
            </span>
          </Tooltip>
        </div>

        <AdPageSlot />
      </div>
    </AccountContentContainer>
  );
}

export default function CreateServer() {
  const { t } = useTranslations();
  const offer = usePaidOffer();
  const [params, setParams] = useSearchParams();

  const resource = useResource({
    queryKey: queryKeys.user.servers.createOptions(),
    queryFn: () => getServerCreateOptions(),
  });

  // the Pelican panel hides the page from an account that cannot create anything; here it says why
  const options = resource.data;
  const atlasOffered = Boolean(options?.atlasEnabled);
  const kind: ServerKind =
    offer.offered && params.get('paid') === '1'
      ? 'paid'
      : atlasOffered && params.get('kind') === 'on-demand'
        ? 'on-demand'
        : 'always-online';
  const pick = (next: ServerKind) => {
    if (next === 'paid') {
      setParams({ paid: '1' }, { replace: true });
    } else if (next === 'on-demand' && atlasOffered) {
      setParams({ kind: 'on-demand' }, { replace: true });
    } else {
      setParams({}, { replace: true });
    }
  };
  const kindPicker = <KindPicker kind={kind} atlasEnabled={atlasOffered} onPick={pick} />;
  // the account's standing keeps it from creating for now (docs/features/standing.md)
  const standing = options?.enabled && options.standing && !options.standing.canCreate ? options.standing : null;
  // a free server needs a Discord account of the player's own (docs/features/anti-alt.md)
  const discordGate = options?.enabled && !standing ? options.discordGate : null;
  const blocked = !options
    ? null
    : !options.enabled
      ? t(`${page}.disabled`, {})
      : !options.allowance.hasPlan
        ? t(`${page}.noPlan`, {})
        : options.games.length === 0
          ? t(`${page}.nothingOffered`, {})
          : null;

  if (kind === 'paid') {
    return <PaidCreate kindPicker={kindPicker} />;
  }
  if (options && !blocked && !standing && !discordGate) {
    return <CreateServerForm options={options} kind={kind} kindPicker={kindPicker} />;
  }

  return (
    <AccountContentContainer title={t(`${page}.title`, {})} subtitle={t(`${page}.subtitle`, {})}>
      {standing ? (
        <StandingNotice standing={standing} kindPicker={kindPicker} />
      ) : discordGate && !blocked ? (
        <DiscordGateNotice gate={discordGate} kindPicker={kindPicker} />
      ) : blocked ? (
        <div className='flex flex-col gap-6'>
          <Text c='dimmed'>{blocked}</Text>
          {kindPicker}
        </div>
      ) : (
        <ResourceView resource={resource}>{() => null}</ResourceView>
      )}
    </AccountContentContainer>
  );
}
