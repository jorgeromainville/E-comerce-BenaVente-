export type Currency = 'PEN' | 'USD';

export const CURRENCIES: readonly Currency[] = ['PEN', 'USD'];

/** Redondeo a dos decimales evitando errores de coma flotante. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Convierte un monto decimal (número o string de Prisma) a céntimos enteros. */
export function toCents(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round((numeric + Number.EPSILON) * 100);
}

/** Convierte céntimos enteros a monto decimal. */
export function fromCents(cents: number): number {
  return round2(cents / 100);
}

/**
 * Convierte céntimos entre PEN y USD usando el tipo de cambio en soles por dólar.
 * Si el tipo de cambio no es válido, devuelve el monto sin convertir.
 */
export function convertCents(
  cents: number,
  from: Currency,
  to: Currency,
  penPerUsd: number,
): number {
  if (from === to) return Math.round(cents);
  if (!Number.isFinite(penPerUsd) || penPerUsd <= 0) return Math.round(cents);
  return from === 'PEN'
    ? Math.round(cents / penPerUsd)
    : Math.round(cents * penPerUsd);
}

/** Formatea céntimos como "S/ 79.90" o "US$ 21.31". */
export function formatCents(cents: number, currency: Currency): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? '-' : '';
  const absolute = Math.abs(safe);
  const whole = Math.floor(absolute / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = String(absolute % 100).padStart(2, '0');
  const prefix = currency === 'PEN' ? 'S/' : 'US$';
  return `${sign}${prefix} ${whole}.${fraction}`;
}

/** Atajo: formatea un monto decimal en la moneda indicada. */
export function formatMoney(
  value: number | string | null | undefined,
  currency: Currency,
): string {
  return formatCents(toCents(value), currency);
}

/** IGV contenido en un importe que ya incluye impuesto. */
export function containedTaxCents(totalCents: number, taxRatePercent: number): number {
  if (!Number.isFinite(taxRatePercent) || taxRatePercent <= 0) return 0;
  return Math.round(totalCents - totalCents / (1 + taxRatePercent / 100));
}

export function otherCurrency(currency: Currency): Currency {
  return currency === 'PEN' ? 'USD' : 'PEN';
}
