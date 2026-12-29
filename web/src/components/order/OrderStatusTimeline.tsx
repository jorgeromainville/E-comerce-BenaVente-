import {
  customerOrderSteps,
  formatDateTime,
  orderStatusLabel,
  type SaleStatus,
} from '../../logic/order.ts';
import type { Sale } from '../../lib/types';
import { Icon } from '../ui/Icon';

interface OrderStatusTimelineProps {
  order: Sale;
}

const CANCELLED_STATES: SaleStatus[] = ['CANCELLED', 'REFUNDED'];

export function OrderStatusTimeline({ order }: OrderStatusTimelineProps) {
  const steps = customerOrderSteps(order.deliveryType);
  const cancelled = CANCELLED_STATES.includes(order.status);
  const currentIndex = steps.findIndex((step) => step.status === order.status);
  const events = order.statusEvents ?? [];

  return (
    <div>
      {cancelled ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">
              Este pedido está {orderStatusLabel(order.status).toLowerCase()}.
            </p>
            {order.cancelReason ? (
              <p className="mt-1 text-xs leading-relaxed text-red-800">
                Motivo: {order.cancelReason}
              </p>
            ) : null}
            {order.cancelledAt ? (
              <p className="mt-1 text-xs text-red-700">
                Registrado el {formatDateTime(order.cancelledAt)}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <ol className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:gap-0">
          {steps.map((step, index) => {
            const done = currentIndex >= 0 && index < currentIndex;
            const current = currentIndex === index;
            const upcoming = currentIndex < 0 || index > currentIndex;
            return (
              <li
                key={step.status}
                className="flex min-w-[5.6rem] flex-1 flex-col items-center gap-2 text-center sm:min-w-0"
                aria-current={current ? 'step' : undefined}
              >
                <div className="flex w-full items-center">
                  <span
                    aria-hidden="true"
                    className={`h-0.5 flex-1 rounded-full ${
                      index === 0 ? 'opacity-0' : done || current ? 'bg-cobalto' : 'bg-tinta/12'
                    }`}
                  />
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      current
                        ? 'bg-cobalto text-hueso ring-4 ring-cobalto/15'
                        : done
                          ? 'bg-cobalto text-hueso'
                          : 'border border-tinta/20 bg-[#fffdf8] text-tinta/40'
                    }`}
                  >
                    {done ? <Icon name="check" size={14} strokeWidth={2.4} /> : index + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-0.5 flex-1 rounded-full ${
                      index === steps.length - 1
                        ? 'opacity-0'
                        : done
                          ? 'bg-cobalto'
                          : 'bg-tinta/12'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] leading-tight sm:text-xs ${
                    current
                      ? 'font-bold text-tinta'
                      : done
                        ? 'font-medium text-tinta/75'
                        : upcoming
                          ? 'text-tinta/45'
                          : 'text-tinta/70'
                  }`}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {events.length > 0 ? (
        <ol className="mt-5 space-y-3 border-t border-tinta/10 pt-4">
          {events.map((event) => (
            <li key={event.id} className="flex items-start gap-3 text-sm">
              <span
                aria-hidden="true"
                className="mt-1.5 size-2 shrink-0 rounded-full bg-cobalto"
              />
              <div className="min-w-0">
                <p className="font-semibold text-tinta">
                  {orderStatusLabel(event.toStatus)}
                  <span className="ml-2 text-xs font-normal text-tinta/50">
                    {formatDateTime(event.createdAt)}
                  </span>
                </p>
                {event.note ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-tinta/65">{event.note}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
