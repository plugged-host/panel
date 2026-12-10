// plugged.host: the sliding sale's curve for Admin › Settings › Economy's preview, the same formula as
// shared/src/settings/economy.rs shaped_percent_on (docs/features/economy.md#sales)

const DAY_MS = 24 * 60 * 60 * 1000;

/** A UTC calendar day as YYYY-MM-DD. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dayNumber(day: string): number {
  return Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
}

function dayOf(number: number): string {
  return utcDay(new Date(number * DAY_MS));
}

/** n / d rounded half up, both whole and not negative. */
function roundHalfUp(n: number, d: number): number {
  return Math.floor((2 * n + d) / (2 * d));
}

/**
 * The percent on each UTC day of a sliding sale with more than 0 % off, oldest first: from the
 * start's day it climbs to `peak` on the peak day, then falls until the end's day (the first day
 * without a sale). Empty while the start, the peak day or the end is missing or out of order.
 */
export function saleCurve(
  peak: number,
  starts: Date | null,
  peakDay: string | null,
  ends: Date | null,
): { day: string; percent: number }[] {
  if (!starts || !ends || !peakDay || !/^\d{4}-\d{2}-\d{2}$/.test(peakDay)) {
    return [];
  }
  const s = dayNumber(utcDay(starts));
  const p = dayNumber(peakDay);
  const e = dayNumber(utcDay(ends));
  const top = Math.min(Math.max(Math.round(peak), 0), 100);
  if (!(s <= p && p < e)) {
    return [];
  }

  const days = [];
  for (let d = s; d < e; d++) {
    const percent = d <= p ? roundHalfUp(top * (d - s + 1), p - s + 1) : roundHalfUp(top * (e - d), e - p);
    if (percent > 0) {
      days.push({ day: dayOf(d), percent });
    }
  }

  return days;
}

/** A few days of the curve for a one-line preview: the first, halfway up, the peak, halfway down, the last. */
export function curveSamples(
  days: { day: string; percent: number }[],
  peakDay: string,
): { day: string; percent: number }[] {
  const peakIndex = days.findIndex((day) => day.day === peakDay);
  if (days.length === 0 || peakIndex < 0) {
    return days.slice(0, 1);
  }
  const last = days.length - 1;
  const picks = [0, Math.ceil(peakIndex / 2), peakIndex, peakIndex + Math.floor((last - peakIndex) / 2), last];

  return [...new Set(picks)].map((index) => days[index]);
}

/** A YYYY-MM-DD day as a short date ("25 Dec") in `locale`, read in UTC. */
export function formatSaleDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );
}
