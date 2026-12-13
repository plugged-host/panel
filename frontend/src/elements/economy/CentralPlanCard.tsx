// plugged.host: the account's plan on the central service, shown in place of the memberships and
// the ways to earn tokens while that service sells plans (docs/features/central-plans.md)
import { Button as MantineButton } from '@mantine/core';
import { useEffect } from 'react';
import { z } from 'zod';
import { formatDateTime } from '@/lib/format/time.ts';
import { intlLocale } from '@/lib/languages.ts';
import { centralPlanSchema } from '@/lib/schemas/user/economy.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

const T = 'elements.centralPlan';

export default function CentralPlanCard({
  plan,
  focus,
}: {
  plan: z.infer<typeof centralPlanSchema>;
  /** Which page the card stands on: its filled button leads to the plans or to earning tokens. */
  focus: 'plan' | 'tokens';
}) {
  const { t, language } = useTranslations();
  const tokens = new Intl.NumberFormat(intlLocale(language), { maximumFractionDigits: 2 }).format(plan.tokens / 100);

  const status = !plan.until
    ? t(`${T}.free`, {})
    : plan.pending
      ? t(`${T}.pending`, {
          date: formatDateTime(plan.until),
          plan: plan.pending.charAt(0).toUpperCase() + plan.pending.slice(1),
        })
      : plan.autoRenew
        ? t(`${T}.renews`, { date: formatDateTime(plan.until) })
        : t(`${T}.ends`, { date: formatDateTime(plan.until) });

  const primary = focus === 'plan' ? plan.plansUrl : plan.tokensUrl;
  const secondary = focus === 'plan' ? plan.tokensUrl : plan.plansUrl;

  // Plans and tokens are the central service's pages: go there, as switched.cloud does. The card
  // stays as the fallback while the browser leaves (or when it blocks the move).
  useEffect(() => {
    window.location.replace(primary);
  }, [primary]);

  return (
    <section className='theme-eco-card'>
      <div className='flex flex-col gap-1'>
        <h3 className='theme-eco-heading'>{t(`${T}.title`, { name: plan.name || plan.key })}</h3>
        <p className='theme-eco-muted'>{status}</p>
        <span className='theme-eco-value'>{t(`${T}.tokens`, { count: tokens })}</span>
        <p className='theme-eco-small'>{t(`${T}.explainer`, {})}</p>
      </div>

      <div className='flex flex-wrap gap-2'>
        <MantineButton component='a' href={primary} target='_blank' rel='noopener' fw={600}>
          {t(focus === 'plan' ? `${T}.managePlan` : `${T}.earnTokens`, {})}
        </MantineButton>
        <MantineButton component='a' href={secondary} target='_blank' rel='noopener' variant='default' fw={600}>
          {t(focus === 'plan' ? `${T}.earnTokens` : `${T}.managePlan`, {})}
        </MantineButton>
      </div>
    </section>
  );
}
