import { Link } from 'react-router-dom';
import { toCents } from '../../logic/money.ts';
import type { Sale } from '../../lib/types';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';
import { orderCurrency, orderExchangeRate } from './OrderTotals';

interface OrderItemsListProps {
  order: Sale;
  className?: string;
}

export function OrderItemsList({ order, className = '' }: OrderItemsListProps) {
  const from = orderCurrency(order);
  const rate = orderExchangeRate(order);

  return (
    <ul className={`divide-y divide-tinta/8 ${className}`}>
      {order.items.map((item) => {
        const variantText = [item.color ?? item.variant?.color, item.size ?? item.variant?.size]
          .filter(Boolean)
          .join(' · ');
        const slug = item.product?.slug;
        const imageUrl = item.product?.imageUrl;
        return (
          <li key={item.id} className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0">
            <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-hueso-dark sm:size-18">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={item.productName}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-tinta/35">
                  <Icon name="bag" size={20} />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              {slug ? (
                <Link
                  to={`/producto/${slug}`}
                  className="font-display text-sm leading-snug font-bold text-tinta hover:text-cobalto sm:text-base"
                >
                  {item.productName}
                </Link>
              ) : (
                <p className="font-display text-sm leading-snug font-bold text-tinta sm:text-base">
                  {item.productName}
                </p>
              )}
              {variantText ? (
                <p className="mt-0.5 text-xs text-tinta/60">{variantText}</p>
              ) : null}
              <p className="mt-1 text-xs text-tinta/60">
                {item.quantity} ×{' '}
                <Money
                  amountCents={toCents(item.unitPrice)}
                  from={from}
                  rate={rate}
                  showSecondary={false}
                />
              </p>
            </div>

            <Money
              amountCents={toCents(item.lineTotal)}
              from={from}
              rate={rate}
              showSecondary={false}
              className="shrink-0 font-display text-sm font-bold text-tinta sm:text-base"
            />
          </li>
        );
      })}
    </ul>
  );
}
