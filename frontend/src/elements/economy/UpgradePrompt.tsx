// plugged.host: account quotes on the action that benefits from a plan. Checkout stays on Accounts.
import { useQuery } from '@tanstack/react-query';
import getBalance from '@/api/me/economy/getBalance.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useUserStore } from '@/stores/user.ts';

type Source = 'navigation' | 'backups' | 'idle' | 'cpu' | 'limbo' | 'plugins' | 'neo' | 'store' | 'locations' | 'queue';

export default function UpgradePrompt({ source, premium = false }: { source: Source; premium?: boolean }) {
  const { t } = useTranslations();
  const cn = useUserStore((state) => state.isCn);
  const { data } = useQuery({ queryKey: queryKeys.user.balance(), queryFn: getBalance, staleTime: 30000 });
  const plan = data?.centralPlan;
  if (!plan?.offers) return null;
  const ultra = premium || ['cpu', 'limbo', 'store'].includes(source) || plan.key !== 'free';
  const price = ultra ? plan.offers.ultra : plan.offers.pro;
  if (price == null || (source === 'locations' && plan.features.level >= (premium ? 2 : 1))) return null;
  const key = ultra ? 'ultra' : 'pro';
  const name = ultra ? 'Ultra' : 'Pro';
  const href = plan.plansUrl + '?via=' + source + '#plan-' + key;
  const label = cn ? '升级' : t('common.button.upgrade', {});
  const amount = t('elements.centralPlan.tokens', { count: price / 100 });
  if (source === 'navigation' || source === 'plugins') {
    return (
      <a className='theme-eco-link shrink-0 text-xs' href={href} target='_blank' rel='noopener' title={amount}>
        {label} → {name}
      </a>
    );
  }
  const benefit = {
    backups: ultra ? 'ten' : 'three',
    idle: ultra ? 'week' : 'days',
    cpu: 'cpu',
    limbo: 'limbo',
    store: 'store',
    locations: premium ? 'premium' : 'plus',
    neo: 'neo',
    queue: 'queue',
  } as const;
  return (
    <div className='my-2 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm'>
      <strong>{name}</strong>
      <span>{t(`elements.centralPlan.${benefit[source]}`, {})}</span>
      <progress
        className='w-20'
        max={Math.max(1, price)}
        value={Math.min(price, Math.max(0, plan.tokens))}
        aria-label={name}
      />
      <a className='theme-eco-link' href={href} target='_blank' rel='noopener'>
        {label} · {plan.tokens / 100} / {amount}
      </a>
      {plan.tokens < price &&
        (cn ? (
          <small>广告链接仅在使用中国大陆以外的 IP 地址时可用。</small>
        ) : (
          <a className='theme-eco-link' href={plan.tokensUrl} target='_blank' rel='noopener'>
            {t('elements.centralPlan.earnTokens', {})}
          </a>
        ))}
    </div>
  );
}
