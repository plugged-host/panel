// plugged.host: a paid server's price from the per-unit prices, the same formula as shared/src/dedicated.rs (docs/features/dedicated.md). Shown only: the panel prices an order itself.

/** One resource's price: `price` per unit in ten-thousandths of a euro, sizes from `min` to `max` in `step`s. */
export interface UnitPrice {
  price: number;
  min: number;
  step: number;
  max: number;
  /** Percent added to each unit above the minimum. */
  extra: number;
  /** Units of the minimum that cost nothing. */
  free: number;
}

export interface Pricing {
  cpu: UnitPrice;
  memory: UnitPrice;
  disk: UnitPrice;
}

/** CPU threads, memory and disk in GB. */
export interface PaidSize {
  threads: number;
  memory: number;
  disk: number;
}

/** MiB in one GB of the paid sizes. */
export const GB = 1024;

/** What `units` cost in millionths of a euro, exact. */
function micros(unit: UnitPrice, units: number): number {
  const paidMin = Math.max(unit.min - Math.min(unit.free, unit.min), 0);
  const above = Math.max(units - unit.min, 0);

  return paidMin * unit.price * 100 + above * unit.price * (100 + Math.max(unit.extra, 0));
}

/** The price of `size` a month in euro cents, rounded half up once at the end. */
export function paidPrice(pricing: Pricing, size: PaidSize): number {
  const total =
    micros(pricing.cpu, size.threads) + micros(pricing.memory, size.memory) + micros(pricing.disk, size.disk);

  return Math.floor((total + 5_000) / 10_000);
}

/** Whether `units` is one of the sizes the resource offers: `min` plus whole steps, up to `max`. */
export function offers(unit: UnitPrice, units: number): boolean {
  return unit.step > 0 && units >= unit.min && units <= unit.max && (units - unit.min) % unit.step === 0;
}

/** The sizes a resource offers, smallest first (at most 500 of them). */
export function unitSteps(unit: UnitPrice): number[] {
  const steps: number[] = [];
  for (let units = unit.min; units <= unit.max && unit.step > 0 && steps.length < 500; units += unit.step) {
    steps.push(units);
  }

  return steps;
}

/** The smallest size offered. */
export function smallestSize(pricing: Pricing): PaidSize {
  return { threads: pricing.cpu.min, memory: pricing.memory.min, disk: pricing.disk.min };
}

/** A unit price in euros as the visitor's language writes them, with up to four decimals (€0.0100). */
export function formatUnitEuro(tenThousandths: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(tenThousandths / 10_000);
}

/** What `units` of one resource add to the monthly price in euro cents, rounded on their own (the size lists). */
export function unitPrice(unit: UnitPrice, units: number): number {
  return Math.floor((micros(unit, units) + 5_000) / 10_000);
}
