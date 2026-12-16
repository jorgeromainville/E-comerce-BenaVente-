export const CURRENCIES = ['PEN', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Convierte montos usando el tipo de cambio expresado en soles por dólar.
 */
export function convertMoney(
  amount: number,
  from: Currency,
  to: Currency,
  penPerUsd: number,
): number {
  if (from === to) {
    return round2(amount);
  }
  if (!Number.isFinite(penPerUsd) || penPerUsd <= 0) {
    throw new Error('El tipo de cambio debe ser mayor a cero');
  }
  return from === 'PEN'
    ? round2(amount / penPerUsd)
    : round2(amount * penPerUsd);
}

/**
 * IGV contenido en un precio final (los precios de tienda ya incluyen impuesto).
 */
export function containedTax(amount: number, taxRate: number): number {
  if (taxRate <= 0) return 0;
  return round2(amount - amount / (1 + taxRate / 100));
}

export function sumMoney(values: number[]): number {
  return round2(values.reduce((total, value) => total + value, 0));
}
