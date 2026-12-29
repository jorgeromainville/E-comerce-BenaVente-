import type { ReactNode } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { computeCartSummary, type DeliveryType } from '../../logic/cart.ts';
import { toCents } from '../../logic/money.ts';
import type { CartItem } from '../../lib/types';
import { Money } from '../ui/Money';

interface CartSummaryProps {
  items: CartItem[];
  deliveryType?: DeliveryType;
  showFreeShippingBar?: boolean;
  footer?: ReactNode;
  className?: string;
}

export function CartSummary({
  items,
  deliveryType = 'DELIVERY',
  showFreeShippingBar = true,
  footer,
  className = '',
}: CartSummaryProps) {
  const { settings } = useSettings();
  const summary = computeCartSummary(
    items.map((item) => ({
      quantity: item.quantity,
      unitPricePenCents: toCents(item.variant.product.price),
    })),
    deliveryType,
    {
      shippingCostPenCents: toCents(settings.shippingCost),
      freeShippingThresholdPenCents: toCents(settings.freeShippingThreshold),
      taxRatePercent: settings.taxRate,
    },
  );

  const isEmpty = items.length === 0;
  const progressPercent = Math.round(summary.freeShippingProgress * 100);

  return (
    <div className={`rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6 ${className}`}>
      <h2 className="font-display text-xl font-bold tracking-tight text-tinta">Resumen del pedido</h2>

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-tinta/70">
            Subtotal <span className="text-tinta/50">({summary.itemCount} {summary.itemCount === 1 ? 'prenda' : 'prendas'})</span>
          </dt>
          <dd className="font-semibold text-tinta">
            <Money amountCents={summary.subtotalPenCents} showSecondary={false} />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-tinta/70">
            Envío
            <span className="block text-xs text-tinta/50">
              {deliveryType === 'PICKUP'
                ? 'Recojo en tienda'
                : `A domicilio · gratis desde ${settings.freeShippingThreshold > 0 ? `S/ ${settings.freeShippingThreshold}` : '—'}`}
            </span>
          </dt>
          <dd className="font-semibold text-tinta">
            {isEmpty ? (
              <span className="text-tinta/45">—</span>
            ) : summary.shippingPenCents === 0 ? (
              <span className="text-emerald-700">Gratis</span>
            ) : (
              <Money amountCents={summary.shippingPenCents} showSecondary={false} />
            )}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 text-xs text-tinta/60">
          <dt>IGV incluido ({settings.taxRate} %)</dt>
          <dd>
            <Money amountCents={summary.taxIncludedPenCents} showSecondary={false} />
          </dd>
        </div>

        <div className="border-t border-dashed border-tinta/15 pt-3.5">
          <div className="flex items-end justify-between gap-4">
            <dt className="font-display text-lg font-bold text-tinta">Total</dt>
            <dd className="text-right">
              <Money
                amountCents={summary.totalPenCents}
                inline={false}
                className="font-display text-xl leading-tight font-extrabold text-tinta"
                secondaryClassName="text-xs font-medium text-tinta/60"
              />
            </dd>
          </div>
        </div>
      </dl>

      {showFreeShippingBar && deliveryType === 'DELIVERY' && summary.hasFreeShippingRule && !isEmpty ? (
        <div className="mt-5 rounded-2xl bg-hueso-dark/55 p-3.5">
          <p className="text-xs leading-relaxed font-medium text-tinta/80">
            {summary.qualifiesFreeShipping ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-800">
                <span aria-hidden="true">✓</span> ¡Tu pedido tiene envío gratis a domicilio!
              </span>
            ) : (
              <>
                Te faltan{' '}
                <Money
                  amountCents={summary.freeShippingRemainingPenCents}
                  showSecondary={false}
                  className="font-bold text-tinta"
                />{' '}
                para el envío gratis.
              </>
            )}
          </p>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-tinta/10"
            role="progressbar"
            aria-label="Progreso para envío gratis"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div
              className="h-full rounded-full bg-cobalto transition-[width] duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      ) : null}

      {footer ? <div className="mt-5">{footer}</div> : null}
    </div>
  );
}
