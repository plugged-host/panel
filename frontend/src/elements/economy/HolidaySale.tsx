// plugged.host: the sale's Holiday look (docs/features/economy.md#sales): a winter card above the prices on the
// store and membership pages, and a strip at the top of every other signed-in page while the sale runs
import { CSSProperties, useState } from 'react';
import { Link, useLocation } from 'react-router';
import CloseButton from '@/elements/buttons/CloseButton.tsx';
import Alert from '@/elements/feedback/Alert.tsx';
import { intlLocale } from '@/lib/languages.ts';
import { formatSaleDay } from '@/lib/sale.ts';
import type { Sale } from '@/lib/schemas/sale.ts';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useCurrentWindow } from '@/providers/CurrentWindowProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';

const T = 'elements.holidaySale';

/*
 * Falling snow, pure CSS (app.css "Holiday sale"): each flake's place, size, speed and start are
 * fixed here, so every card snows the same. Still under prefers-reduced-motion.
 */
const FLAKES: { x: number; y: number; size: number; time: number; delay: number; drift: number }[] = [
  { x: 4, y: 12, size: 4, time: 11, delay: -2, drift: 10 },
  { x: 9, y: 64, size: 3, time: 14, delay: -9, drift: -8 },
  { x: 15, y: 30, size: 5, time: 12, delay: -5, drift: 12 },
  { x: 21, y: 82, size: 3, time: 16, delay: -12, drift: 6 },
  { x: 27, y: 8, size: 4, time: 13, delay: -1, drift: -10 },
  { x: 33, y: 50, size: 2, time: 10, delay: -7, drift: 8 },
  { x: 39, y: 22, size: 3, time: 15, delay: -3, drift: -6 },
  { x: 45, y: 74, size: 4, time: 12, delay: -10, drift: 10 },
  { x: 51, y: 40, size: 2, time: 11, delay: -6, drift: -12 },
  { x: 57, y: 14, size: 5, time: 17, delay: -14, drift: 6 },
  { x: 63, y: 58, size: 3, time: 13, delay: -4, drift: -8 },
  { x: 69, y: 28, size: 4, time: 15, delay: -11, drift: 10 },
  { x: 75, y: 88, size: 2, time: 10, delay: -2, drift: -6 },
  { x: 81, y: 46, size: 3, time: 14, delay: -8, drift: 8 },
  { x: 87, y: 18, size: 4, time: 12, delay: -13, drift: -10 },
  { x: 92, y: 70, size: 3, time: 16, delay: -5, drift: 6 },
  { x: 97, y: 36, size: 2, time: 11, delay: -9, drift: -8 },
  { x: 48, y: 92, size: 3, time: 13, delay: -1, drift: 12 },
];

function Snow() {
  return (
    <span className='theme-sale-snow' aria-hidden='true'>
      {FLAKES.map((flake) => (
        <span
          key={`${flake.x}-${flake.y}`}
          style={
            {
              '--flake-x': `${flake.x}%`,
              '--flake-y': `${flake.y}%`,
              '--flake-size': `${flake.size}px`,
              '--flake-time': `${flake.time}s`,
              '--flake-delay': `${flake.delay}s`,
              '--flake-drift': `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

/** A small six-armed snowflake for the strip's start, white like the card's snow. */
function Flake() {
  return (
    <svg className='theme-sale-strip-flake' viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
      <path
        d='M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9.6 3.8 12 5.6l2.4-1.8M9.6 20.2 12 18.4l2.4 1.8'
        stroke='currentColor'
        strokeWidth='1.6'
        strokeLinecap='round'
        fill='none'
      />
    </svg>
  );
}

/** The card's sentence: today, tomorrow, the peak or the last day. A flat sale keeps the page's own line. */
export function saleSentence(t: ReturnType<typeof useTranslations>['t'], sale: Sale, flat: string): string {
  if (sale.tomorrow <= 0) {
    return t(`${T}.lastDay`, { percent: sale.percent });
  }
  if (sale.peak && sale.peak === sale.today) {
    return t(`${T}.peakToday`, { percent: sale.percent, tomorrow: sale.tomorrow });
  }
  if (sale.peak) {
    return t(`${T}.today`, { percent: sale.percent, tomorrow: sale.tomorrow });
  }

  return flat;
}

function Curve({ sale }: { sale: Sale }) {
  const { t, language } = useTranslations();
  const locale = intlLocale(language);
  const top = Math.max(1, ...sale.days.map((day) => day.percent));
  const first = sale.days[0];
  const last = sale.days[sale.days.length - 1];
  if (!first || !last) return null;

  return (
    <figure className='theme-sale-curve'>
      <div
        className='theme-sale-bars'
        role='img'
        aria-label={t(`${T}.curveLabel`, {
          first: formatSaleDay(first.day, locale),
          last: formatSaleDay(last.day, locale),
          peak: sale.peakPercent,
          date: sale.peak ? formatSaleDay(sale.peak, locale) : '',
        })}
      >
        {sale.days.map((day) => (
          <span
            key={day.day}
            className='theme-sale-bar'
            data-when={day.day < sale.today ? 'past' : day.day === sale.today ? 'today' : 'later'}
            data-peak={day.day === sale.peak ? '' : undefined}
            style={{ blockSize: `${Math.max(6, (day.percent / top) * 100)}%` }}
          >
            {day.day === sale.peak && (
              <span className='theme-sale-peak'>
                {t(`${T}.peakLabel`, { percent: day.percent, date: formatSaleDay(day.day, locale) })}
              </span>
            )}
          </span>
        ))}
      </div>
      <figcaption className='theme-sale-axis'>
        <span>{formatSaleDay(first.day, locale)}</span>
        <span>{formatSaleDay(last.day, locale)}</span>
      </figcaption>
    </figure>
  );
}

/** The Holiday card: the sale's name, today's and tomorrow's percent and, for a sliding sale, its curve. */
export function HolidaySaleCard({ sale, flat }: { sale: Sale; flat: string }) {
  const { t } = useTranslations();

  return (
    <section className='theme-sale-card'>
      <Snow />
      <div className='theme-sale-head'>
        <div className='theme-sale-body'>
          <h2 className='theme-sale-title'>{sale.name ?? t(`${T}.defaultName`, {})}</h2>
          <p className='theme-sale-text'>{saleSentence(t, sale, flat)}</p>
        </div>
        <p className='theme-sale-figure'>
          <span className='theme-sale-number'>{t(`${T}.percent`, { percent: sale.percent })}</span>
          <span className='theme-sale-unit'>{t(`${T}.offToday`, {})}</span>
        </p>
      </div>
      {sale.days.length > 1 && <Curve sale={sale} />}
    </section>
  );
}

/** The sale above a page's prices: the Holiday card, or with the Plain look a note titled with its name. */
export function SaleNotice({ sale, flat, plainTitle }: { sale: Sale; flat: string; plainTitle: string }) {
  if (sale.look === 'holiday') {
    return <HolidaySaleCard sale={sale} flat={flat} />;
  }

  return (
    <Alert color='blue' title={sale.name ?? plainTitle}>
      {flat}
    </Alert>
  );
}

const DISMISSED_KEY = 'holiday_sale_strip';

function dismissedOn(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

// the store and membership pages show the card instead, the admin pages nothing
function quietPath(pathname: string): boolean {
  return pathname === '/store' || pathname === '/membership' || pathname.startsWith('/admin');
}

/** The strip at the top of every signed-in page while a Holiday sale runs, hidden until the next UTC day once closed. */
export function HolidaySaleStrip() {
  const { t } = useTranslations();
  const { pathname } = useLocation();
  const { user, impersonating } = useAuth();
  const { id } = useCurrentWindow();
  const sale = useGlobalStore((state) => state.settings.economy?.sale ?? null);
  const [hidden, setHidden] = useState(() => (sale ? dismissedOn() === sale.today : false));

  if (!sale || sale.look !== 'holiday' || !user || user.suspended || impersonating || id || hidden) {
    return null;
  }
  if (quietPath(pathname)) {
    return null;
  }

  const name = sale.name ?? t(`${T}.defaultName`, {});
  const text =
    sale.tomorrow <= 0
      ? t(`${T}.strip.lastDay`, { name, percent: sale.percent })
      : sale.tomorrow === sale.percent && !sale.peak
        ? t(`${T}.strip.flat`, { name, percent: sale.percent })
        : t(`${T}.strip.today`, { name, percent: sale.percent, tomorrow: sale.tomorrow });
  const toStore = sale.covers !== 'memberships';

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, sale.today);
    } catch {
      // private windows: hidden for this page view only
    }
    setHidden(true);
  };

  return (
    <div className='theme-main theme-main-banner'>
      <div className='theme-sale-strip'>
        <Flake />
        <p className='theme-sale-strip-text'>
          {text}{' '}
          <Link to={toStore ? '/store' : '/membership'} className='theme-sale-strip-link'>
            {t(toStore ? `${T}.strip.toStore` : `${T}.strip.toMemberships`, {})}
          </Link>
        </p>
        <CloseButton
          size='sm'
          variant='transparent'
          className='theme-sale-strip-close'
          aria-label={t(`${T}.strip.dismiss`, {})}
          onClick={dismiss}
        />
      </div>
    </div>
  );
}
