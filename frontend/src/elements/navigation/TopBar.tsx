// plugged.host 3.5.0: compact horizontal top bar combining Search / Quick actions
// and the account's Subscription, Credits, Funds and Tokens summary so the sidebar stays clean.
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import getBalance from '@/api/me/economy/getBalance.ts';
import UpgradePrompt from '@/elements/economy/UpgradePrompt.tsx'; // plugged.host
import Kbd from '@/elements/typography/Kbd.tsx';
import { intlLocale } from '@/lib/languages.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { getShortcutDefinition } from '@/lib/quickActions/coreShortcuts.tsx';
import { useShortcutOverrides } from '@/lib/quickActions/shortcutOverrides.ts';
import { effectiveBinding, ModifierKey, ShortcutBinding } from '@/lib/quickActions/shortcuts.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import { useQuickActionsStore } from '@/stores/quickActions.ts';

const MODIFIER_ORDER: ModifierKey[] = ['ctrlOrMeta', 'ctrl', 'meta', 'alt', 'shift'];

function modifierLabel(modifier: ModifierKey, isMac: boolean): string {
  switch (modifier) {
    case 'ctrlOrMeta':
      return isMac ? 'Cmd' : 'Ctrl';
    case 'meta':
      return 'Cmd';
    case 'alt':
      return isMac ? 'Opt' : 'Alt';
    case 'ctrl':
      return 'Ctrl';
    case 'shift':
      return 'Shift';
  }
}

function formatBindingCompact(binding: ShortcutBinding, isMac: boolean): string {
  const parts = MODIFIER_ORDER.filter((m) => binding.modifiers.includes(m)).map((m) => modifierLabel(m, isMac));
  parts.push(binding.key === ' ' ? 'Space' : binding.key.length === 1 ? binding.key.toUpperCase() : binding.key);
  return parts.join('+');
}

function StatItem({ label, value, to, dot }: { label: string; value: string; to: string | null; dot?: boolean }) {
  const inner = (
    <span className='flex items-center justify-between gap-2 text-[11px] leading-tight whitespace-nowrap'>
      <span className='text-neutral-400'>{label}</span>
      <span className='flex items-center gap-1 font-semibold text-neutral-100 tabular-nums'>
        {value}
        {dot && <span className='h-1.5 w-1.5 rounded-full bg-emerald-400' aria-label='Daily reward available' />}
      </span>
    </span>
  );

  if (!to) {
    return <div className='px-2.5 py-0.5'>{inner}</div>;
  }

  return (
    <Link
      to={to}
      className='rounded-md px-2.5 py-0.5 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/20'
    >
      {inner}
    </Link>
  );
}

export default function TopBar() {
  const { language } = useTranslations();
  const setOpen = useQuickActionsStore((state) => state.setOpen);
  const overrides = useShortcutOverrides();
  const economy = useGlobalStore((state) => state.settings.economy);

  const { data: balance } = useQuery({
    queryKey: queryKeys.user.balance(),
    queryFn: getBalance,
    refetchInterval: 60_000,
  });

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const definition = getShortcutDefinition('general.quickActions');
  const binding = definition ? effectiveBinding(definition, overrides) : null;
  const hint = binding ? formatBindingCompact(binding, isMac) : null;

  const number = new Intl.NumberFormat(intlLocale(language));
  const funds =
    balance?.funds !== null && balance?.funds !== undefined
      ? new Intl.NumberFormat(intlLocale(language), { style: 'currency', currency: 'EUR' }).format(balance.funds / 100)
      : '—';
  const credits = balance?.credits !== null && balance?.credits !== undefined ? number.format(balance.credits) : '—';
  const tokens = balance?.tokens !== null && balance?.tokens !== undefined ? number.format(balance.tokens) : '—';
  const subscription = balance?.centralPlan?.name ?? 'Free';

  const hasSummary =
    !!balance &&
    (balance.centralPlan !== null || balance.credits !== null || balance.tokens !== null || balance.funds !== null);

  return (
    <header className='sticky top-0 z-30 hidden lg:flex items-center gap-3 px-6 h-12 border-b border-white/8 bg-(--theme-background)/90 backdrop-blur-sm'>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className='flex items-center gap-2.5 flex-1 max-w-xl h-8 px-3 rounded-lg border border-white/10 bg-white/[0.03] text-xs text-neutral-400 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-neutral-200 cursor-pointer'
      >
        <FontAwesomeIcon icon={faMagnifyingGlass} className='text-[11px] opacity-80' />
        <span className='flex-1 text-left truncate'>Search servers, pages &amp; quick actions…</span>
        {hint && <Kbd size='xs'>{hint}</Kbd>}
      </button>

      {hasSummary && <UpgradePrompt source='navigation' />}
      {hasSummary && (
        <div className='ms-auto grid grid-cols-2 gap-x-2 gap-y-0 rounded-lg border border-white/10 bg-white/[0.03] px-1 py-0.5 shrink-0'>
          <StatItem label='Subscription' value={subscription} to='/account/membership' />
          <StatItem label='Credits' value={credits} to={economy?.creditsEnabled ? '/account/store' : null} />
          <StatItem label='Funds' value={funds} to='/account/membership' />
          <StatItem
            label='Tokens'
            value={tokens}
            to={economy?.tokensEnabled ? '/account/tokens' : null}
            dot={!!balance?.streakClaimable}
          />
        </div>
      )}
    </header>
  );
}
