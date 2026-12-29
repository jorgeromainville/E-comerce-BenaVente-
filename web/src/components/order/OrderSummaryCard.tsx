import { useSettings } from '../../context/SettingsContext';
import { formatMoney, toCents } from '../../logic/money.ts';
import {
  deliveryTypeLabel,
  formatDateTime,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../../logic/order.ts';
import type { Sale } from '../../lib/types';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';
import { OrderItemsList } from './OrderItemsList';
import { OrderTotals, orderExchangeRate } from './OrderTotals';

interface OrderSummaryCardProps {
  order: Sale;
  /** Muestra el bloque de entrega y pago (por defecto true). */
  showDetails?: boolean;
  className?: string;
}

export function OrderSummaryCard({ order, showDetails = true, className = '' }: OrderSummaryCardProps) {
  const { settings } = useSettings();
  const payment = order.payments?.[0] ?? null;
  const isPickup = order.deliveryType === 'PICKUP';

  return (
    <div className={`rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6 ${className}`}>
      <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
        Resumen del pedido
      </h2>
      <p className="mt-1 text-xs text-tinta/55">
        Pedido {order.code} · {formatDateTime(order.createdAt)}
      </p>

      <OrderItemsList order={order} className="mt-4" />

      <div className="mt-4 border-t border-tinta/10 pt-4">
        <OrderTotals order={order} />
      </div>

      {showDetails ? (
        <div className="mt-5 grid gap-4 border-t border-tinta/10 pt-5 text-sm sm:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-tinta/55 uppercase">
              <Icon name={isPickup ? 'store' : 'truck'} size={15} className="text-cobalto" />
              {deliveryTypeLabel(order.deliveryType)}
            </h3>
            <div className="mt-2 space-y-1 leading-relaxed text-tinta/75">
              {isPickup ? (
                <p>{settings.pickupAddress}</p>
              ) : (
                <p>{order.deliveryAddress ?? 'Dirección registrada en el pedido'}</p>
              )}
              {order.deliveryReference ? (
                <p className="text-xs text-tinta/60">Ref: {order.deliveryReference}</p>
              ) : null}
              {order.contactPhone ? (
                <p className="text-xs text-tinta/60">Contacto: {order.contactPhone}</p>
              ) : null}
              {order.notes ? (
                <p className="text-xs text-tinta/60">Notas: {order.notes}</p>
              ) : null}
            </div>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-tinta/55 uppercase">
              <Icon name="card" size={15} className="text-cobalto" />
              Pago
            </h3>
            <div className="mt-2 space-y-1 leading-relaxed text-tinta/75">
              <p>
                {paymentMethodLabel(order.paymentMethod)}
                {payment ? (
                  <span className="ml-1.5 rounded-full bg-hueso-dark px-2 py-0.5 text-[11px] font-semibold text-tinta/70">
                    {paymentStatusLabel(payment.status)}
                  </span>
                ) : null}
              </p>
              {payment ? (
                <>
                  <p className="text-xs text-tinta/60">
                    Cobro:{' '}
                    <span className="font-semibold text-tinta/75">
                      {formatMoney(payment.amount, payment.currency === 'USD' ? 'USD' : 'PEN')}
                    </span>
                    {payment.originalAmount !== null && payment.originalAmount !== undefined ? (
                      <>
                        {' '}
                        · Original:{' '}
                        <Money
                          amountCents={toCents(payment.originalAmount)}
                          from={payment.originalCurrency === 'USD' ? 'USD' : 'PEN'}
                          rate={orderExchangeRate(order)}
                          showSecondary={false}
                        />
                      </>
                    ) : null}
                  </p>
                  {payment.provider ? (
                    <p className="text-xs text-tinta/55">
                      Pasarela: {payment.provider === 'MOCKPAY' ? 'MockPay (prueba)' : payment.provider}
                    </p>
                  ) : null}
                  {payment.paidAt ? (
                    <p className="text-xs text-tinta/55">
                      Aprobado el {formatDateTime(payment.paidAt)}
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-xs text-tinta/55">Aún no hay un pago registrado.</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
