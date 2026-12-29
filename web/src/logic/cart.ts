import { containedTaxCents } from './money.ts';

export type DeliveryType = 'PICKUP' | 'DELIVERY';

export interface CartPricingItem {
  quantity: number;
  /** Precio unitario en céntimos de sol (precio base de tienda). */
  unitPricePenCents: number;
  /** IGV de la línea; si no se indica se usa el de la configuración. */
  taxRatePercent?: number;
}

export interface CartPricingSettings {
  shippingCostPenCents: number;
  freeShippingThresholdPenCents: number;
  taxRatePercent: number;
}

export interface CartSummary {
  lineCount: number;
  itemCount: number;
  subtotalPenCents: number;
  shippingPenCents: number;
  totalPenCents: number;
  /** IGV contenido en las líneas (informativo, ya está dentro del subtotal). */
  taxIncludedPenCents: number;
  /** Cuánto falta en soles para alcanzar envío gratis a domicilio (0 si no aplica). */
  freeShippingRemainingPenCents: number;
  freeShippingProgress: number;
  hasFreeShippingRule: boolean;
  qualifiesFreeShipping: boolean;
  isFreeShipping: boolean;
}

/**
 * Calcula los totales estimados del carrito en céntimos de sol.
 * Replica la regla de la API: recojo gratis; delivery gratis desde el umbral.
 */
export function computeCartSummary(
  items: CartPricingItem[],
  deliveryType: DeliveryType,
  settings: CartPricingSettings,
): CartSummary {
  const lineCount = items.length;
  const itemCount = items.reduce((sum, item) => sum + Math.max(item.quantity, 0), 0);
  const subtotalPenCents = items.reduce(
    (sum, item) => sum + Math.max(item.unitPricePenCents, 0) * Math.max(item.quantity, 0),
    0,
  );

  const threshold = Math.max(settings.freeShippingThresholdPenCents, 0);
  const hasFreeShippingRule = threshold > 0;
  const qualifiesFreeShipping = hasFreeShippingRule && subtotalPenCents >= threshold;
  const isFreeShipping =
    lineCount === 0 || deliveryType === 'PICKUP' || qualifiesFreeShipping;
  const shippingPenCents =
    lineCount === 0 || isFreeShipping ? 0 : Math.max(settings.shippingCostPenCents, 0);

  const totalPenCents = subtotalPenCents + shippingPenCents;
  const taxIncludedPenCents = items.reduce(
    (sum, item) =>
      sum +
      containedTaxCents(
        Math.max(item.unitPricePenCents, 0) * Math.max(item.quantity, 0),
        item.taxRatePercent ?? settings.taxRatePercent,
      ),
    0,
  );

  const freeShippingRemainingPenCents =
    lineCount > 0 && deliveryType === 'DELIVERY' && hasFreeShippingRule && !qualifiesFreeShipping
      ? Math.max(threshold - subtotalPenCents, 0)
      : 0;

  const freeShippingProgress =
    hasFreeShippingRule && lineCount > 0
      ? Math.min(1, subtotalPenCents / threshold)
      : 0;

  return {
    lineCount,
    itemCount,
    subtotalPenCents,
    shippingPenCents,
    totalPenCents,
    taxIncludedPenCents,
    freeShippingRemainingPenCents,
    freeShippingProgress,
    hasFreeShippingRule,
    qualifiesFreeShipping,
    isFreeShipping,
  };
}

/** Descuento porcentual entero (0 si no hay precio anterior válido). */
export function discountPercent(
  price: number | string,
  compareAtPrice: number | string | null | undefined,
): number {
  const current = Number(price);
  const previous = Number(compareAtPrice);
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= current || previous <= 0) {
    return 0;
  }
  return Math.round((1 - current / previous) * 100);
}
