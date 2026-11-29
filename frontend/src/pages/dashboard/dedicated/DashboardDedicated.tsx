// plugged.host: the Paid page, apart from the free servers: what Paid adds, the account's Funds, its
// paid servers with their months, and "Build your server", which opens the create page with Paid picked
// (PaidBuilder.tsx): the player picks the size, the price follows from the per-unit prices
// (docs/features/dedicated.md)
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import getBalance from '@/api/me/economy/getBalance.ts';
import getDedicatedOptions from '@/api/server/getDedicatedOptions.ts';
import AddFundsLink, { formatEuro } from '@/elements/AddFundsLink.tsx';
import Button from '@/elements/buttons/Button.tsx';
import AccountContentContainer from '@/elements/containers/AccountContentContainer.tsx';
import ResourceView from '@/elements/ResourceView.tsx';
import Text from '@/elements/typography/Text.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import { PaidServer } from '@/lib/schemas/server/billing.ts';
import { useResource } from '@/plugins/resource/useResource.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import { PaidBillingActions, PaidStatus, paidSizeLabel } from './PaidBilling.tsx';
import usePaidOffer from './usePaidOffer.ts';

const page = 'pages.account.dedicated';

/** What Paid adds over the free servers. */
const BENEFITS = ['threads', 'memory', 'queue', 'limbo'] as const;

/** The account's Funds and where to add more; without noprofit.space, that plans go through support. */
function FundsCard({ selfService }: { selfService: boolean }) {
  const { t, language } = useTranslations();
  const balance = useQuery({
    queryKey: queryKeys.user.balance(),
    queryFn: getBalance,
    refetchInterval: 60_000,
    enabled: selfService,
  });

  if (!selfService) {
    return (
      <section className='theme-eco-card'>
        <p className='theme-eco-text'>{t(`${page}.funds.support`, {})}</p>
      </section>
    );
  }

  const funds = balance.data?.funds ?? null;

  return (
    <section className='theme-eco-card'>
      <div className='flex flex-col gap-1'>
        <h3 className='theme-eco-heading'>{t(`${page}.funds.title`, {})}</h3>
        <span className='theme-eco-value'>{funds === null ? '…' : formatEuro(funds, language)}</span>
      </div>
      <div className='flex flex-col items-start gap-3'>
        <p className='theme-eco-text'>{t(`${page}.funds.note`, {})}</p>
        <AddFundsLink />
      </div>
    </section>
  );
}

/** The account's paid servers, each with its month and the owner's buttons. */
function PaidServers({ servers }: { servers: PaidServer[] }) {
  const { t, language } = useTranslations();

  if (servers.length === 0) {
    return null;
  }

  return (
    <section className='flex flex-col gap-3'>
      <h2 className='theme-eco-heading'>{t(`${page}.servers.title`, {})}</h2>
      <div className='theme-eco-card'>
        <div className='theme-rows'>
          {servers.map((server) => {
            const price = t(`${page}.perMonth`, { price: formatEuro(server.price, language) });

            return (
              <div key={server.uuid} className='theme-row'>
                <div className='theme-row-text'>
                  <Link to={`/server/${server.uuidShort}`} className='theme-row-title theme-eco-link'>
                    {server.name}
                  </Link>
                  <p className='theme-row-body'>
                    {paidSizeLabel(t, server.threads, server.memory, server.disk)} · {price}
                  </p>
                  <PaidStatus subscription={server} />
                </div>
                <div className='theme-row-actions'>
                  <PaidBillingActions serverUuid={server.uuid} serverName={server.name} subscription={server} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** "Build your server" with the smallest size's price: the create page with Paid picked. */
function BuildCard() {
  const { t } = useTranslations();
  const navigate = useNavigate();
  const offer = usePaidOffer();

  return (
    <section className='theme-eco-card'>
      <div className='flex flex-col gap-1'>
        <h3 className='theme-eco-heading'>{t(`${page}.build.title`, {})}</h3>
        <p className='theme-eco-text'>{t(`${page}.upsell.card`, {})}</p>
      </div>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        {offer.from && <span className='theme-eco-value'>{t(`${page}.upsell.from`, { price: offer.from })}</span>}
        <Button onClick={() => navigate('/create?paid=1')}>{t(`${page}.upsell.build`, {})}</Button>
      </div>
    </section>
  );
}

export default function DashboardDedicated() {
  const { t } = useTranslations();
  const name = useGlobalStore((state) => state.settings.games?.dedicatedName) || 'Paid';
  const accountsUrl = useGlobalStore((state) => state.settings.noprofit?.accountsUrl);

  const resource = useResource({
    queryKey: queryKeys.user.servers.dedicated(),
    queryFn: getDedicatedOptions,
  });

  const selfService = resource.data?.selfService ?? false;

  return (
    <AccountContentContainer
      title={name}
      subtitle={t(selfService ? `${page}.subtitle` : `${page}.description`, { name })}
    >
      <ResourceView resource={resource}>
        {({ pricing, servers }) => (
          <div className='flex flex-col gap-6'>
            <section className='theme-eco-card'>
              <h2 className='theme-eco-heading'>{t(`${page}.benefits.title`, {})}</h2>
              <ul className='grid gap-x-6 gap-y-2 md:grid-cols-2'>
                {BENEFITS.map((benefit) => (
                  <li key={benefit} className='theme-eco-text flex items-center gap-3'>
                    <FontAwesomeIcon
                      icon={faCircleCheck}
                      className='shrink-0'
                      style={{ color: 'var(--theme-accent-bright)' }}
                    />
                    {t(`${page}.benefits.${benefit}`, {})}
                  </li>
                ))}
              </ul>
            </section>

            <FundsCard selfService={selfService} />

            <PaidServers servers={servers} />

            {pricing ? <BuildCard /> : <Text c='dimmed'>{t(`${page}.empty`, {})}</Text>}

            {selfService && accountsUrl && (
              <a
                href={`${accountsUrl.replace(/\/+$/, '')}/funds`}
                target='_blank'
                rel='noopener noreferrer'
                className='theme-eco-link self-start text-sm'
              >
                {t(`${page}.history`, {})}
              </a>
            )}
          </div>
        )}
      </ResourceView>
    </AccountContentContainer>
  );
}
