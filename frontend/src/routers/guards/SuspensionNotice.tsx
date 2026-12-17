// plugged.host: what the owner and subusers of a suspended server read, in place of the conflict
// block (docs/features/suspension.md).
import { Button as MantineButton } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { httpErrorToHuman } from '@/api/axios.ts';
import getBalance from '@/api/me/economy/getBalance.ts';
import createTicket from '@/api/me/tickets/createTicket.ts';
import getServerBilling from '@/api/server/billing/getServerBilling.ts';
import payServerBillingAhead from '@/api/server/billing/payServerBillingAhead.ts';
import getServer from '@/api/server/getServer.ts';
import getServerSuspension from '@/api/server/suspension/getServerSuspension.ts';
import AddFundsLink, { formatEuro } from '@/elements/AddFundsLink.tsx';
import Button from '@/elements/buttons/Button.tsx';
import TitleCard from '@/elements/data-display/TitleCard.tsx';
import List from '@/elements/layout/List.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import Text from '@/elements/typography/Text.tsx';
import { formatDateTime } from '@/lib/format/time.ts';
import { intlLocale } from '@/lib/languages.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { serverAltGround, serverAltSuspensionSchema, serverSchema } from '@/lib/schemas/server/server.ts';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useServerStore } from '@/stores/server.ts';

/**
 * The time left until `deleteAt` in words ("in 3 days", "in 5 hours", "now"). Rounded down, so it
 * never says more time is left than there is; the exact date is shown beside it.
 */
function deletionIn(deleteAt: Date, now: number, language: string): string {
  const seconds = Math.floor((deleteAt.getTime() - now) / 1000);
  const locale = intlLocale(language);

  // less than a minute left, or due: the purge deletes it on its next run (every 5 minutes)
  if (seconds < 60) {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(0, 'second');
  }

  // always a number: rounded-down days are not calendar days, so "tomorrow" could be wrong
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
  if (seconds < 3_600) {
    return format.format(Math.floor(seconds / 60), 'minute');
  }
  if (seconds < 172_800) {
    return format.format(Math.floor(seconds / 3_600), 'hour');
  }

  return format.format(Math.floor(seconds / 86_400), 'day');
}

const base = 'elements.screenBlock.serverConflict.suspension';
const unpaidBase = `${base}.unpaid`;
const altBase = `${base}.alt`;

/**
 * A paid server suspended because its month could not be paid: its owner pays it now from
 * noprofit.space Funds, which lifts the suspension (docs/features/dedicated.md).
 */
function PayNow({ server }: { server: z.infer<typeof serverSchema> }) {
  const { t, language } = useTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const updateServer = useServerStore((state) => state.updateServer);
  const [loading, setLoading] = useState(false);

  const billing = useQuery({
    queryKey: queryKeys.server(server.uuid).billing(),
    queryFn: () => getServerBilling(server.uuid),
  });
  const balance = useQuery({
    queryKey: queryKeys.user.balance(),
    queryFn: getBalance,
    refetchInterval: 60_000,
  });

  const price = billing.data?.subscription?.price ?? null;
  const funds = balance.data ? (balance.data.funds ?? 0) : null;
  const short = price !== null && funds !== null && funds < price;

  const pay = () => {
    setLoading(true);
    payServerBillingAhead(server.uuid)
      .then(async (fresh) => {
        queryClient.setQueryData(queryKeys.server(server.uuid).billing(), fresh);
        queryClient.invalidateQueries({ queryKey: queryKeys.user.balance() });
        queryClient.invalidateQueries({ queryKey: queryKeys.user.servers.all() });
        addToast(t(`${unpaidBase}.paid`, {}), 'success');
        updateServer(await getServer(server.uuid));
      })
      .catch((error) => {
        addToast(httpErrorToHuman(error), 'error');
        queryClient.invalidateQueries({ queryKey: queryKeys.user.balance() });
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className='flex flex-col items-start gap-2'>
      {price !== null && (
        <p className='text-(--mantine-color-text)'>
          {funds === null
            ? t(`${unpaidBase}.price`, { price: formatEuro(price, language) })
            : t(`${unpaidBase}.priceFunds`, {
                price: formatEuro(price, language),
                funds: formatEuro(funds, language),
              })}
        </p>
      )}
      {short && (
        <>
          <p>{t(`${unpaidBase}.short`, {})}</p>
          <AddFundsLink />
        </>
      )}
      <Button loading={loading} disabled={short || price === null || billing.isLoading} onClick={pay}>
        {t(`${unpaidBase}.payNow`, {})}
      </Button>
    </div>
  );
}

/** A part of the block: a short heading and what belongs under it. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={4}>
      <Text size='sm' fw={600}>
        {title}
      </Text>
      {children}
    </Stack>
  );
}

/**
 * The owner's account was suspended by the central anti-alt review: when, whether a person decided,
 * the kinds of signal and how to ask for a review. Only kinds of signal: never another account, an
 * address, a browser or a score (shared/src/anti_alt.rs).
 */
function AltDetails({ alt }: { alt: z.infer<typeof serverAltSuspensionSchema> }) {
  const { t } = useTranslations();
  const grounds = alt.grounds.filter(
    (ground): ground is z.infer<typeof serverAltGround> => serverAltGround.safeParse(ground).success,
  );

  return (
    <>
      <Text size='sm'>
        {alt.at ? t(`${altBase}.lead`, { date: formatDateTime(alt.at) }) : t(`${altBase}.leadUndated`, {})}{' '}
        {t(alt.automatic ? `${altBase}.automatic` : `${altBase}.decided`, {})}
      </Text>
      {grounds.length > 0 && (
        <Section title={t(`${altBase}.groundsTitle`, {})}>
          <List size='sm' spacing={2}>
            {grounds.map((ground) => (
              <List.Item key={ground}>{t(`${altBase}.ground.${ground}`, {})}</List.Item>
            ))}
          </List>
        </Section>
      )}
      <Section title={t(`${altBase}.meansTitle`, {})}>
        <Text size='sm' c='dimmed'>
          {t(`${altBase}.means`, {})}
        </Text>
      </Section>
    </>
  );
}

export default function SuspensionNotice({ server }: { server: z.infer<typeof serverSchema> }) {
  const { t, language } = useTranslations();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [reviewing, setReviewing] = useState(false);
  const review = async () => {
    setReviewing(true);
    try {
      const ticket = await createTicket({
        subject: 'Suspension review',
        category: 'abuse',
        serverUuid: server.uuid,
        body: 'Please review this suspension, explain the decision and restore access if eligible.',
      });
      navigate(`/account/support/${ticket.ticket.uuid}`);
    } catch (error) {
      addToast(httpErrorToHuman(error), 'error');
    } finally {
      setReviewing(false);
    }
  };
  const suspension = server.suspension;
  const isAlt = suspension?.kind === 'alt';

  // the time left counts down while the page stays open
  const deleteAt = suspension?.deleteAt?.getTime() ?? null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deleteAt === null) return;

    const interval = setInterval(() => setNow(Date.now()), 60_000);

    return () => clearInterval(interval);
  }, [deleteAt]);

  // why the owner's account was suspended, for its owner only; the general text when it fails
  const altDetails = useQuery({
    queryKey: queryKeys.server(server.uuid).suspension(),
    queryFn: () => getServerSuspension(server.uuid),
    enabled: isAlt && server.isOwner,
    retry: false,
    staleTime: 60_000,
  });
  const alt = isAlt && server.isOwner ? (altDetails.data?.alt ?? null) : null;

  const lead = !suspension
    ? t('elements.screenBlock.serverConflict.contentSuspended', {})
    : suspension.suspended
      ? t(`${base}.by.${suspension.kind}`, { date: formatDateTime(suspension.suspended) })
      : t('elements.screenBlock.serverConflict.contentSuspended', {});

  const help = (
    <div className='flex flex-wrap justify-end gap-3'>
      {server.isOwner && (
        <MantineButton loading={reviewing} onClick={review}>
          {t(`${base}.neoReview`, {})}
        </MantineButton>
      )}
      {/* the panel's own support tickets (docs/features/tickets.md) */}
      <MantineButton component={Link} to='/account/support' variant='default' fw={600}>
        {t(`${base}.openTicket`, {})}
      </MantineButton>
      {suspension?.helpUrl && (
        // neo's support link, else the Discord invite (the Pelican panel's "Get help" action)
        <MantineButton
          component='a'
          href={suspension.helpUrl}
          target='_blank'
          rel='noopener noreferrer'
          variant='default'
          fw={600}
        >
          {t(`${base}.getHelp`, {})}
        </MantineButton>
      )}
    </div>
  );

  return (
    <div className='flex justify-center lg:mt-6 mt-2'>
      <TitleCard
        className='w-full max-w-2xl'
        title={t(`${base}.title`, {})}
        description={alt ? undefined : lead}
        footer={help}
      >
        <Stack gap='md' className='text-start'>
          <Text size='sm'>
            {t(`${base}.filesLocked`, {})}{' '}
            <a className='theme-link-action' href='https://zaleris.com/terms#suspension'>
              §9
            </a>
          </Text>
          {isAlt && (
            <a className='theme-link-action' href='https://zaleris.com/terms#anti-alt'>
              {t(`${altBase}.appeal`, {})} · §15
            </a>
          )}
          {alt && <AltDetails alt={alt} />}
          {/* an anti-alt suspension's stored reason is the panel's own English line: the text above says it */}
          {suspension?.reason && !isAlt && (
            <Section title={t(`${base}.reasonTitle`, {})}>
              <Text size='sm' className='whitespace-pre-line break-words'>
                {suspension.reason}
              </Text>
            </Section>
          )}
          {/* the purge's deletion time (suspension_delete_at); none: never deleted, nothing said */}
          {suspension?.deleteAt && (
            <Section title={t(`${base}.deletionTitle`, {})}>
              <Text size='sm'>
                {t(`${base}.deletesIn`, {
                  time: deletionIn(suspension.deleteAt, now, language),
                  date: formatDateTime(suspension.deleteAt, false, false),
                })}
              </Text>
              {/* an unpaid month is no mistake to be sure of: paying it in time keeps the server */}
              {suspension.kind !== 'unpaid' && (
                <Text size='sm' c='dimmed'>
                  {t(`${base}.notEarlier`, {})}
                </Text>
              )}
            </Section>
          )}
          {suspension?.kind === 'unpaid' && server.isOwner && <PayNow server={server} />}
          {/* the appeal is the owner's: a subuser only learns where to get help */}
          <Section title={t(isAlt && server.isOwner ? `${altBase}.appealTitle` : `${base}.helpTitle`, {})}>
            <Text size='sm' c='dimmed'>
              {isAlt && server.isOwner ? t(`${altBase}.appeal`, {}) : t(`${base}.helpLink`, {})}
            </Text>
          </Section>
        </Stack>
      </TitleCard>
    </div>
  );
}
