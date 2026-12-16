import { DeliveryType } from '../../generated/prisma/client.js';
import {
  containedTax,
  convertMoney,
  round2,
  sumMoney,
} from './money.js';
import type { Currency } from './money.js';

export interface PricingLineInput {
  unitPricePen: number;
  quantity: number;
  taxRate: number;
  /** Descuento en la moneda de la venta, aplicado sobre la línea. */
  discount?: number;
}

export interface PricedLine {
  unitPrice: number;
  quantity: number;
  taxRate: number;
  discount: number;
  lineTotal: number;
  taxAmount: number;
}

export interface SaleTotals {
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
}

/**
 * Convierte el precio base (PEN) a la moneda de la venta y calcula el total
 * de la línea junto con el IGV contenido.
 */
export function priceOrderLine(
  input: PricingLineInput,
  currency: Currency,
  exchangeRate: number,
): PricedLine {
  const unitPrice = convertMoney(
    input.unitPricePen,
    'PEN',
    currency,
    exchangeRate,
  );
  const discount = round2(input.discount ?? 0);
  const gross = round2(unitPrice * input.quantity);
  const lineTotal = round2(gross - discount);

  return {
    unitPrice,
    quantity: input.quantity,
    taxRate: input.taxRate,
    discount,
    lineTotal,
    taxAmount: containedTax(lineTotal, input.taxRate),
  };
}

/**
 * Consolida líneas ya tarifadas: subtotal antes de descuentos, descuentos,
 * IGV contenido y total a cobrar (sin envío).
 */
export function summarizeSaleLines(lines: PricedLine[]): SaleTotals {
  const subtotal = sumMoney(
    lines.map((line) => round2(line.lineTotal + line.discount)),
  );
  const discountTotal = sumMoney(lines.map((line) => line.discount));
  const taxTotal = sumMoney(lines.map((line) => line.taxAmount));

  return {
    subtotal,
    discountTotal,
    taxTotal,
    total: round2(subtotal - discountTotal),
  };
}

export interface ShippingInput {
  deliveryType: DeliveryType;
  /** Subtotal de la venta en su moneda (sin envío). */
  subtotal: number;
  currency: Currency;
  exchangeRate: number;
  /** Costo de envío configurado, en soles. */
  shippingCostPen: number;
  /** Monto mínimo en soles para envío gratis (0 = sin envío gratis). */
  freeShippingThresholdPen: number;
}

/**
 * Calcula el costo de envío en la moneda de la venta. Recojo en tienda es
 * gratuito; delivery es gratis si el subtotal en soles alcanza el umbral.
 */
export function calculateShippingCost(input: ShippingInput): number {
  if (input.deliveryType !== DeliveryType.DELIVERY) {
    return 0;
  }

  const subtotalPen = convertMoney(
    input.subtotal,
    input.currency,
    'PEN',
    input.exchangeRate,
  );
  const qualifiesFree =
    input.freeShippingThresholdPen > 0 &&
    subtotalPen >= input.freeShippingThresholdPen;

  if (qualifiesFree) {
    return 0;
  }

  return convertMoney(
    input.shippingCostPen,
    'PEN',
    input.currency,
    input.exchangeRate,
  );
}
