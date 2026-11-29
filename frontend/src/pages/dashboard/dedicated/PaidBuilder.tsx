// plugged.host: the create page with Paid (dedicated) picked: the create page's sections in its order (details, game, software, location, resources, EULA, the deploy row), with the dedicated locations, CPU threads, memory and storage picked from lists that say what each adds to the price, and the price paid with noprofit.space Funds, or the size sent to support as a ticket (docs/features/dedicated.md)
import { faDiceFive, faGamepad } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { httpErrorToHuman } from '@/api/axios.ts';
import getBalance from '@/api/me/economy/getBalance.ts';
import getServerCreateOptions from '@/api/server/getServerCreateOptions.ts';
import orderDedicatedServer from '@/api/server/orderDedicatedServer.ts';
import AddFundsLink, { formatEuro } from '@/elements/AddFundsLink.tsx';
import ActionIcon from '@/elements/buttons/ActionIcon.tsx';
import Button from '@/elements/buttons/Button.tsx';
import TitleCard from '@/elements/data-display/TitleCard.tsx';
import Spinner from '@/elements/feedback/Spinner.tsx';
import Checkbox from '@/elements/input/Checkbox.tsx';
import Choice from '@/elements/input/Choice.tsx';
import Select from '@/elements/input/Select.tsx';
import TextInput from '@/elements/input/TextInput.tsx';
import Tooltip from '@/elements/overlays/Tooltip.tsx';
import Text from '@/elements/typography/Text.tsx';
import { intlLocale } from '@/lib/languages.ts';
import { closestLocation, sortByPing, useLocationPings } from '@/lib/locationPing.ts';
import {
  formatUnitEuro,
  GB,
  offers,
  PaidSize,
  Pricing,
  paidPrice,
  smallestSize,
  UnitPrice,
  unitPrice,
  unitSteps,
} from '@/lib/paidPricing.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { randomWord } from '@/lib/randomWord.ts';
import { serverCreateDedicatedLocationSchema } from '@/lib/schemas/server/create.ts';
import Signal from '@/pages/dashboard/create/Signal.tsx';
import { SETUP_PATH } from '@/pages/server/minecraft/setup/useMinecraftSetup.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { paidSizeLabel } from './PaidBilling.tsx';

type DedicatedLocation = z.infer<typeof serverCreateDedicatedLocationSchema>;
type Resource = 'threads' | 'memory' | 'disk';

const page = 'pages.account.dedicated';
const create = 'pages.account.createServer';

/** The longest name, the create page's (NAME_MAX in shared/src/server_creation.rs). */
const NAME_MAX = 191;

/** A dedicated node of the location has the threads, memory and disk for `size` now. */
function fits(location: DedicatedLocation, size: PaidSize): boolean {
  return location.rooms.some(
    (room) =>
      room.threads >= size.threads &&
      room.memory >= size.memory * GB &&
      (room.disk === null || room.disk >= size.disk * GB),
  );
}

/** One resource: a list of the sizes offered, each with what it adds to the monthly price, and its price per unit under it. */
function ResourceSelect({
  resource,
  unit,
  value,
  onChange,
}: {
  resource: Resource;
  unit: UnitPrice;
  value: number;
  onChange: (value: number) => void;
}) {
  const { t, language } = useTranslations();
  const amount = (units: number) =>
    resource === 'threads'
      ? t(units === 1 ? `${page}.build.threadOne` : `${page}.build.threadsValue`, { threads: String(units) })
      : t(`${page}.build.gb`, { gb: String(units) });
  const data = unitSteps(unit).map((units) => {
    const cents = unitPrice(unit, units);

    return {
      value: String(units),
      label: t(`${page}.build.option`, {
        size: amount(units),
        price: cents > 0 ? formatEuro(cents, language) : t(`${page}.build.included`, {}),
      }),
    };
  });

  const notes = [
    t(resource === 'threads' ? `${page}.build.perThread` : `${page}.build.perGb`, {
      price: formatUnitEuro(unit.price, intlLocale(language)),
    }),
    unit.free > 0 ? t(`${page}.build.free`, { free: String(unit.free) }) : null,
    unit.extra > 0 ? t(`${page}.build.extra`, { percent: String(unit.extra), min: String(unit.min) }) : null,
  ].filter(Boolean);

  return (
    <Select
      label={t(`${page}.build.${resource}`, {})}
      required
      data={data}
      value={String(value)}
      onChange={(picked) => picked && onChange(Number(picked))}
      description={notes.join(' · ')}
      inputWrapperOrder={['label', 'input', 'description']}
    />
  );
}

export default function PaidBuilder({
  pricing,
  locations,
  selfService,
  productName,
  kindPicker,
}: {
  /** The create page's Free / Paid choice, shown first. */
  kindPicker?: ReactNode;
  pricing: Pricing;
  locations: DedicatedLocation[];
  /** Ordered here and paid with Funds; otherwise sent to support. */
  selfService: boolean;
  productName: string;
}) {
  const { t, language } = useTranslations();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // the create page's games, and the sidebar's balance (the same caches)
  const options = useQuery({
    queryKey: queryKeys.user.servers.createOptions(),
    queryFn: () => getServerCreateOptions(),
  });
  const balance = useQuery({
    queryKey: queryKeys.user.balance(),
    queryFn: getBalance,
    refetchInterval: 60_000,
    enabled: selfService,
  });

  const [picked, setPicked] = useState<PaidSize>(() => smallestSize(pricing));
  // a size the prices no longer offer (changed meanwhile) starts again from the smallest
  const size: PaidSize = {
    threads: offers(pricing.cpu, picked.threads) ? picked.threads : pricing.cpu.min,
    memory: offers(pricing.memory, picked.memory) ? picked.memory : pricing.memory.min,
    disk: offers(pricing.disk, picked.disk) ? picked.disk : pricing.disk.min,
  };
  const [locationUuid, setLocationUuid] = useState<string | null>(null);
  const [name, setName] = useState(() => randomWord());
  const [eggUuid, setEggUuid] = useState<string | null>(null);
  const [variant, setVariant] = useState<string | null>(null);
  const [eula, setEula] = useState(true);
  const [loading, setLoading] = useState(false);

  const games = options.data?.games ?? [];
  const game = games.find((option) => option.eggUuid === eggUuid) ?? games[0] ?? null;
  // as on the create page: a game whose setup asks for the software (Minecraft) starts on the first
  const asksSoftware = !!game && !game.setup && game.variants.length > 1;
  const chosenVariant =
    (asksSoftware && game.variants.find((option) => option.value === variant)?.value) ||
    game?.variants[0]?.value ||
    null;

  // the visitor's own ping per location, as on the free side (lib/locationPing.ts): until they pick
  // one themselves, the closest location with room for the size is the one selected, else the first
  const pings = useLocationPings(locations);
  const withRoom = locations.map((option) => ({ ...option, unlocked: true, available: fits(option, size) }));
  const closest = closestLocation(withRoom, pings);
  const location =
    locations.find((option) => option.uuid === locationUuid && fits(option, size)) ??
    (locationUuid === null
      ? (locations.find((option) => option.uuid === closest) ?? locations.find((option) => fits(option, size)) ?? null)
      : null);

  const price = paidPrice(pricing, size);
  const priceText = formatEuro(price, language);
  const sizeText = paidSizeLabel(t, size.threads, size.memory * GB, size.disk * GB);

  // Funds are noprofit.space's (null without a linked account): nothing to pay with then
  const funds = selfService && balance.data ? (balance.data.funds ?? 0) : null;
  const short = funds !== null && funds < price;

  const reason = (() => {
    if (!location) return t(`${create}.reason.location`, {});
    if (!game) return t(`${create}.reason.game`, {});
    if (!name.trim() || name.trim().length > NAME_MAX) {
      return t(`${create}.reason.name`, { name: t(`${create}.name`, {}), max: String(NAME_MAX) });
    }
    if (game.eula && !eula) return t(`${create}.eula`, {});
    if (selfService && price <= 0) return t(`${page}.build.noPrice`, {});
    if (short) return t(`${page}.modal.short`, { missing: formatEuro(price - (funds ?? 0), language) });

    return null;
  })();

  const setResource = (resource: Resource, value: number) => setPicked({ ...size, [resource]: value });

  // the create page's danger notification: the title, then why
  const notifyFailed = (message: ReactNode) =>
    addToast(
      <div>
        <div className='font-semibold'>{t(`${create}.toast.failed`, {})}</div>
        <div>{message}</div>
      </div>,
      'error',
    );

  // without self-service: a billing ticket with the size, its price and the choices
  const orderThroughSupport = () => {
    const body = [
      t(`${page}.orderBody`, { name: productName, size: sizeText, price: priceText }),
      location ? t(`${page}.orderLocation`, { location: location.name }) : null,
      game ? t(`${page}.orderGame`, { game: game.name }) : null,
    ]
      .filter(Boolean)
      .join('\n');

    const params = new URLSearchParams({
      subject: t(`${page}.orderSubject`, { name: productName, size: sizeText }),
      body,
    });
    navigate(`/account/support?${params.toString()}`);
  };

  const submit = () => {
    if (loading || reason || !game || !location) return;
    if (!selfService) {
      orderThroughSupport();
      return;
    }
    if (funds === null) return;

    setLoading(true);
    orderDedicatedServer({
      cpuThreads: size.threads,
      memory: size.memory * GB,
      disk: size.disk * GB,
      locationUuid: location.uuid,
      name: name.trim(),
      eggUuid: game.eggUuid,
      variant: chosenVariant,
      eula: game.eula && eula,
    })
      .then((server) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.servers.all() });
        queryClient.invalidateQueries({ queryKey: queryKeys.user.balance() });
        addToast(t(`${page}.modal.paid`, { price: priceText }), 'success');
        // a server that waits for its setup opens on it (docs/features/minecraft.md#setup)
        navigate(`/server/${server.uuidShort}${game.setup ? SETUP_PATH : ''}`);
      })
      .catch((error) => {
        // the API's reasons are lower case without a full stop; the notification shows a sentence
        const message = httpErrorToHuman(error);
        notifyFailed(`${message.charAt(0).toUpperCase()}${message.slice(1)}${/[.!?]$/.test(message) ? '' : '.'}`);
        // the Funds, the prices or the room may have changed meanwhile
        queryClient.invalidateQueries({ queryKey: queryKeys.user.balance() });
        queryClient.invalidateQueries({ queryKey: queryKeys.user.servers.dedicated() });
        setLoading(false);
      });
  };

  return (
    <div className='theme-create-page'>
      {kindPicker}

      <TitleCard title={t(`${create}.details`, {})}>
        <TextInput
          label={t(`${create}.name`, {})}
          placeholder=''
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          maxLength={NAME_MAX}
          required
          rightSectionPointerEvents='all'
          rightSection={
            <Tooltip label={t(`${create}.randomName`, {})}>
              <ActionIcon variant='subtle' color='gray' onClick={() => setName((current) => randomWord(current))}>
                <FontAwesomeIcon icon={faDiceFive} />
              </ActionIcon>
            </Tooltip>
          }
        />
      </TitleCard>

      <TitleCard title={t(`${create}.game`, {})}>
        {options.isLoading ? (
          <Spinner.Centered />
        ) : games.length === 0 ? (
          <Text size='sm' c='dimmed'>
            {t(`${create}.nothingOffered`, {})}
          </Text>
        ) : (
          <div className='theme-choice-grid theme-choice-grid-4'>
            {games.map((option) => (
              <Choice
                key={option.eggUuid}
                centered
                selected={option.eggUuid === game?.eggUuid}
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
        )}
      </TitleCard>

      {asksSoftware && (
        <TitleCard title={t(`${create}.software`, {})} description={t(`${create}.softwareDescription`, {})}>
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

      <TitleCard title={t(`${create}.location`, {})}>
        {locations.length === 0 ? (
          <Text size='sm' c='dimmed'>
            {t(`${page}.build.noLocations`, {})}
          </Text>
        ) : (
          <div className='theme-choice-grid theme-choice-grid-3'>
            {sortByPing(locations, pings, (option) => fits(option, size)).map((option) => {
              const room = fits(option, size);

              return (
                <Choice
                  key={option.uuid}
                  radio
                  disabled={!room}
                  selected={option.uuid === location?.uuid}
                  onSelect={() => setLocationUuid(option.uuid)}
                  corner={pings[option.uuid] !== undefined ? <Signal ms={pings[option.uuid]} /> : undefined}
                  media={
                    option.flag ? (
                      <span className='theme-choice-flag' aria-hidden>
                        <img src={`/flags/${option.flag}.svg`} alt='' loading='lazy' />
                      </span>
                    ) : undefined
                  }
                >
                  <span className='theme-choice-title'>{option.name}</span>
                  {!room && <span className='theme-choice-text'>{t(`${page}.build.soldOut`, {})}</span>}
                </Choice>
              );
            })}
          </div>
        )}
      </TitleCard>

      <TitleCard title={t(`${create}.resources`, {})} description={t(`${page}.build.description`, {})}>
        <div className='flex flex-col gap-4'>
          <div className='grid grid-cols-1 gap-6 sm:grid-cols-3'>
            <ResourceSelect
              resource='threads'
              unit={pricing.cpu}
              value={size.threads}
              onChange={(value) => setResource('threads', value)}
            />
            <ResourceSelect
              resource='memory'
              unit={pricing.memory}
              value={size.memory}
              onChange={(value) => setResource('memory', value)}
            />
            <ResourceSelect
              resource='disk'
              unit={pricing.disk}
              value={size.disk}
              onChange={(value) => setResource('disk', value)}
            />
          </div>
          <Text size='sm' c='dimmed'>
            {t(`${page}.build.diskShared`, {})}
          </Text>
        </div>
      </TitleCard>

      {game?.eula && (
        <TitleCard title={t(`${create}.eula`, {})}>
          <div className='flex flex-col gap-2'>
            <Checkbox
              aria-label={t(`${create}.eula`, {})}
              checked={eula}
              onChange={(e) => setEula(e.currentTarget.checked)}
            />
            <Text size='sm' c='dimmed'>
              {t(`${create}.eulaDescription`, {})}
            </Text>
          </div>
        </TitleCard>
      )}

      {/* the create page's deploy row: the size, its price and the Funds on the left, the one button on the right */}
      <div className='theme-deploy'>
        <div className='theme-deploy-summary'>
          <span>
            {sizeText} · {t(`${page}.perMonth`, { price: priceText })}
          </span>
          {selfService && (
            <>
              <span>
                {funds === null
                  ? t(`${page}.modal.fundsLoading`, {})
                  : t(`${page}.modal.funds`, { funds: formatEuro(funds, language) })}
              </span>
              {funds !== null && !short && (
                <span>{t(`${page}.modal.left`, { rest: formatEuro(funds - price, language) })}</span>
              )}
              <span>{t(`${page}.modal.renewal`, {})}</span>
            </>
          )}
          {reason && <span className='theme-deploy-reason'>{reason}</span>}
          {short && <AddFundsLink />}
        </div>
        <Tooltip label={reason} disabled={!reason}>
          <span>
            <Button
              disabled={!!reason || (selfService && funds === null) || options.isLoading}
              loading={loading}
              onClick={submit}
            >
              {selfService ? t(`${page}.modal.pay`, { price: priceText }) : t(`${page}.order`, {})}
            </Button>
          </span>
        </Tooltip>
      </div>
    </div>
  );
}
