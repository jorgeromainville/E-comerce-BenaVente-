import { toCents, type Currency } from '../../logic/money.ts';
import type { Sale } from '../../lib/types';
import { Money } from '../ui/Money';

export function orderCurrency(order: Pick<Sale, 'currency'>): Currency {
  return order.currency === 'USD' ? 'USD' : 'PEN';
}

export function orderExchangeRate(order: Pick<Sale, 'exchangeRate'>): number | undefined {
  const rate = Number(order.exchangeRate);
  return Number.isFinite(rate) && rate > 0 ? rate : undefined;
}

interface OrderTotalsProps {
  order: Sale;
  className?: string;
}

/** Totales de un pedido en su moneda registrada, con equivalencia en la moneda de visualización. */
export function OrderTotals({ order, className = '' }: OrderTotalsProps) {
  const from = orderCurrency(order);
  const rate = orderExchangeRate(order);
  const discountCents = toCents(order.discountTotal);
  const shippingCents = toCents(order.shippingCost);
  const taxCents = toCents(order.taxTotal);

  return (
    <dl className={`space-y-2.5 text-sm ${className}`}>
      <div className="flex items-center justify-between gap-4">
        <dt className="text-tinta/70">Subtotal</dt>
        <dd className="font-semibold text-tinta">
          <Money amountCents={toCents(order.subtotal)} from={from} rate={rate} showSecondary={false} />
        </dd>
      </div>

      {discountCents > 0 ? (
        <div className="flex items-center justify-between gap-4">
          <dt className="text-tinta/70">Descuento</dt>
          <dd className="font-semibold text-emerald-700">
            <Money amountCents={-discountCents} from={from} rate={rate} showSecondary={false} />
          </dd>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-4">
        <dt className="text-tinta/70">
          Envío
          <span className="block text-xs text-tinta/50">
            {order.deliveryType === 'PICKUP' ? 'Recojo en tienda' : 'Entrega a domicilio'}
          </span>
        </dt>
        <dd className="font-semibold text-tinta">
          {shippingCents === 0 ? (
            <span className="text-emerald-700">Gratis</span>
          ) : (
            <Money amountCents={shippingCents} from={from} rate={rate} showSecondary={false} />
          )}
        </dd>
      </div>

      <div className="flex items-center justify-between gap-4 text-xs text-tinta/60">
        <dt>IGV incluido</dt>
        <dd>
          <Money amountCents={taxCents} from={from} rate={rate} showSecondary={false} />
        </dd>
      </div>

      <div className="border-t border-dashed border-tinta/15 pt-3">
        <div className="flex items-end justify-between gap-4">
          <dt className="font-display text-lg font-bold text-tinta">Total</dt>
          <dd className="text-right">
            <Money
              amountCents={toCents(order.total)}
              from={from}
              rate={rate}
              inline={false}
              className="font-display text-xl leading-tight font-extrabold text-tinta"
              secondaryClassName="text-xs font-medium text-tinta/60"
            />
          </dd>
        </div>
      </div>
    </dl>
  );
}
