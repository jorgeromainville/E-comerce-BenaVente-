import { useMockpay } from '../../hooks/useMockpay';
import { formatCents, toCents } from '../../logic/money.ts';
import type { Sale } from '../../lib/types';
import { Button, buttonStyles } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Spinner } from '../ui/Spinner';

interface MockpayPanelProps {
  order: Sale;
  autoStart?: boolean;
  onUpdate?: (order: Sale) => void;
  onPaid?: () => void;
}

/** Panel de pago MockPay (sandbox): intención en USD, pasarela y confirmación. */
export function MockpayPanel({ order, autoStart = false, onUpdate, onPaid }: MockpayPanelProps) {
  const { intent, creating, confirming, error, paid, start, confirm } = useMockpay({
    orderId: order.id,
    orderStatus: order.status,
    autoStart,
    onUpdate,
    onPaid,
  });

  if (order.status !== 'PENDING_PAYMENT') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-tinta/10 bg-[#fffdf8] px-4 py-3.5 text-sm text-tinta/70">
        <Icon name="info" size={18} className="mt-0.5 shrink-0 text-cobalto" />
        <p>Este pedido ya no está pendiente de pago.</p>
      </div>
    );
  }

  return (
    <section
      aria-label="Pago de prueba con MockPay"
      className="rounded-[1.5rem] border border-cobalto/25 bg-cobalto/[0.045] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cobalto px-2.5 py-1 text-[11px] font-bold text-hueso">
          <Icon name="shield" size={13} />
          MockPay · Sandbox
        </span>
        <span className="text-xs font-semibold text-tinta/60">Pedido {order.code}</span>
      </div>

      <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-tinta">
        Pago de prueba con MockPay
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-tinta/70">
        Se cobra en dólares (US$) usando el tipo de cambio de la tienda. No se realiza ningún
        cobro real.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <p className="leading-snug">{error}</p>
        </div>
      ) : null}

      {!intent && creating ? (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#fffdf8] px-4 py-4 text-sm text-tinta/75" role="status">
          <Spinner className="size-5 text-cobalto" />
          Preparando tu pago de prueba…
        </div>
      ) : null}

      {!intent && !creating ? (
        <div className="mt-5">
          <Button onClick={() => void start()} size="lg">
            <Icon name="card" size={18} />
            {error ? 'Reintentar pago' : 'Pagar ahora'}
          </Button>
        </div>
      ) : null}

      {intent ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-tinta/10 bg-[#fffdf8] px-4 py-4">
            <p className="text-[11px] font-semibold tracking-wide text-tinta/50 uppercase">
              Monto a pagar en MockPay
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-tinta">
              {formatCents(toCents(intent.amount), 'USD')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-tinta/60">
              Equivale a{' '}
              {formatCents(
                toCents(intent.originalAmount),
                intent.originalCurrency === 'USD' ? 'USD' : 'PEN',
              )}{' '}
              · Tipo de cambio: 1 US$ = S/ {Number(intent.exchangeRate).toFixed(2)}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <a
              href={intent.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: 'secondary', className: 'flex-1' })}
            >
              Abrir pasarela MockPay
              <Icon name="external" size={16} />
            </a>
            <Button
              onClick={() => void confirm()}
              loading={confirming}
              disabled={paid}
              className="flex-1"
            >
              <Icon name="check" size={17} />
              Confirmar pago (sandbox)
            </Button>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-tinta/60" role="status" aria-live="polite">
            {paid ? (
              <>
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-emerald-700" />
                <span className="font-semibold text-emerald-800">Pago confirmado. Actualizando tu pedido…</span>
              </>
            ) : (
              <>
                <Spinner className="mt-0.5 size-3.5 shrink-0 text-cobalto" />
                <span>
                  Esperando confirmación del pago… Esta pantalla se actualiza sola cuando MockPay
                  aprueba el cobro. También puedes confirmarlo aquí mismo en modo sandbox.
                </span>
              </>
            )}
          </p>
        </div>
      ) : null}
    </section>
  );
}
