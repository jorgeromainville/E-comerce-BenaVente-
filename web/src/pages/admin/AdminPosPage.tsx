import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { PosCashPanel } from '../../components/admin/PosCashPanel';
import { PosProductBrowser } from '../../components/admin/PosProductBrowser';
import { PosTicket, type PosCheckoutInput } from '../../components/admin/PosTicket';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import {
  createPosSale,
  errorMessage,
  getCurrentCashSession,
  getSales,
  isApiError,
} from '../../lib/api';
import type { CashSession, Paginated, PosPaymentMethod, Sale } from '../../lib/types';
import {
  addPosLine,
  posAvailable,
  removePosLine,
  setPosLineQuantity,
  type PosLine,
} from '../../logic/admin.ts';
import { formatCents, toCents } from '../../logic/money.ts';
import { formatDateTime } from '../../logic/order.ts';

const TERMINAL_ID = 'POS-01';

const POS_PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
};

function makeIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `pos-${cryptoApi.randomUUID()}`;
  }
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function AdminPosPage() {
  const { settings } = useSettings();
  const toast = useToast();

  const [session, setSession] = useState<CashSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [lines, setLines] = useState<PosLine[]>([]);
  const [ticketResetToken, setTicketResetToken] = useState(0);
  const [browserRefreshToken, setBrowserRefreshToken] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const idempotencyKeyRef = useRef('');

  const [sales, setSales] = useState<Paginated<Sale> | null>(null);
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [salesReloadKey, setSalesReloadKey] = useState(0);

  useSeo({
    title: 'Panel · Punto de venta',
    description: 'Caja y punto de venta presencial de BenaVente.',
    path: '/admin/pos',
    noindex: true,
  });

  const refreshSession = useCallback(async () => {
    setSessionLoading(true);
    try {
      const current = await getCurrentCashSession(TERMINAL_ID);
      setSession(current);
      setSessionError(null);
    } catch (err) {
      setSession(null);
      setSessionError(
        isApiError(err) && err.statusCode === 403
          ? 'Esta caja está abierta por otro usuario. Pide que la cierren o pide a un administrador que registre la venta.'
          : errorMessage(err, 'No pudimos consultar el estado de la caja. Revisa tu conexión.'),
      );
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    let active = true;
    setSalesLoading(true);
    setSalesError(null);
    getSales({ channel: 'POS', page: 1, limit: 5 })
      .then((result) => {
        if (active) setSales(result);
      })
      .catch((err) => {
        if (!active) return;
        setSales(null);
        setSalesError(errorMessage(err, 'No pudimos cargar las últimas ventas.'));
      })
      .finally(() => {
        if (active) setSalesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [salesReloadKey]);

  // Si cambia el ticket, el siguiente cobro usa una clave de idempotencia nueva.
  useEffect(() => {
    idempotencyKeyRef.current = '';
  }, [lines]);

  const ticketQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of lines) map[line.variantId] = line.quantity;
    return map;
  }, [lines]);

  const canSell = Boolean(session && session.status === 'OPEN');
  const blockedMessage = sessionError
    ? 'La caja no está disponible; revisa el aviso superior.'
    : !sessionLoading && !session
      ? 'Abre la caja para poder cobrar en el punto de venta.'
      : null;

  function handleAdd(item: Omit<PosLine, 'quantity'>) {
    const available = posAvailable(item.stock);
    if (available <= 0) return;
    const current = lines.find((line) => line.variantId === item.variantId)?.quantity ?? 0;
    if (current >= available) {
      toast.info('Ya agregaste todo el stock disponible de esta variante.');
      return;
    }
    setCheckoutError(null);
    setLines((prev) => addPosLine(prev, item));
  }

  function handleQuantity(variantId: string, quantity: number) {
    setCheckoutError(null);
    setLines((prev) => setPosLineQuantity(prev, variantId, quantity));
  }

  function handleRemove(variantId: string) {
    setCheckoutError(null);
    setLines((prev) => removePosLine(prev, variantId));
  }

  function handleClear() {
    setCheckoutError(null);
    setLines([]);
  }

  async function handleCheckout(input: PosCheckoutInput) {
    if (submitting || lines.length === 0) return;
    setSubmitting(true);
    setCheckoutError(null);
    const key = idempotencyKeyRef.current || makeIdempotencyKey();
    idempotencyKeyRef.current = key;

    try {
      const sale = await createPosSale({
        items: lines.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
        paymentMethod: input.method as PosPaymentMethod,
        currency: 'PEN',
        terminalId: TERMINAL_ID,
        ...(input.amountReceived !== null ? { amountReceived: input.amountReceived } : {}),
        ...(input.notes ? { notes: input.notes } : {}),
        idempotencyKey: key,
      });
      idempotencyKeyRef.current = '';
      setLastSale(sale);
      setLines([]);
      setTicketResetToken((token) => token + 1);
      setBrowserRefreshToken((token) => token + 1);
      toast.success(`Venta ${sale.code} registrada por ${formatCents(toCents(sale.total), 'PEN')}.`);
      await refreshSession();
      setSalesReloadKey((value) => value + 1);
    } catch (err) {
      setCheckoutError(
        errorMessage(err, 'No pudimos registrar la venta. Revisa el stock y vuelve a intentarlo.'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  const lastSaleChangeCents = lastSale
    ? lastSale.changeGiven != null
      ? toCents(lastSale.changeGiven)
      : lastSale.amountReceived != null
        ? toCents(lastSale.amountReceived) - toCents(lastSale.total)
        : 0
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Punto de venta"
        description="Cobra en tienda con la caja del terminal POS-01. Las ventas descuentan stock al instante y quedan en soles (PEN)."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-tinta/12 bg-[#fffdf8] px-3.5 py-2 text-xs font-semibold text-tinta/70">
            <Icon name="store" size={15} className="text-cobalto" />
            Terminal {TERMINAL_ID}
          </span>
        }
      />

      <PosCashPanel
        terminalId={TERMINAL_ID}
        session={session}
        loading={sessionLoading}
        error={sessionError}
        onRefresh={() => void refreshSession()}
        onChanged={refreshSession}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <PosProductBrowser
            onAdd={handleAdd}
            ticketQuantities={ticketQuantities}
            refreshToken={browserRefreshToken}
            disabled={submitting}
          />

          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                  Últimas ventas de caja
                </h2>
                <p className="text-xs text-tinta/55">Tickets recientes registrados en el POS.</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSalesReloadKey((value) => value + 1)}
                loading={salesLoading}
                aria-label="Recargar últimas ventas"
                className="size-9 px-0"
              >
                <Icon name="refresh" size={15} />
              </Button>
            </div>

            {salesError ? (
              <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {salesError}
              </p>
            ) : salesLoading && !sales ? (
              <LoadingBlock label="Cargando ventas…" />
            ) : sales && sales.items.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-tinta/15 px-4 py-5 text-center text-sm text-tinta/60">
                Aún no hay ventas de caja. La primera aparecerá aquí al cobrar un ticket.
              </p>
            ) : sales ? (
              <ul
                className={`mt-3 divide-y divide-tinta/8 ${salesLoading ? 'opacity-60' : ''}`}
              >
                {sales.items.map((sale) => {
                  const summary = sale.items
                    .map((item) => `${item.quantity}× ${item.productName}`)
                    .join(', ');
                  return (
                    <li key={sale.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-tinta">
                          {sale.code}
                          <Badge tone="success">Completada</Badge>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-tinta/60">{summary}</p>
                        <p className="text-[11px] text-tinta/45">
                          {formatDateTime(sale.createdAt)}
                          {sale.cashier?.fullName ? ` · ${sale.cashier.fullName}` : ''}
                          {sale.paymentMethod
                            ? ` · ${POS_PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod}`
                            : ''}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-tinta">
                        {formatCents(toCents(sale.total), sale.currency === 'USD' ? 'USD' : 'PEN')}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        </div>

        <div className="min-w-0 xl:sticky xl:top-20">
          <PosTicket
            lines={lines}
            taxRatePercent={settings.taxRate}
            canSell={canSell}
            blockedMessage={blockedMessage}
            submitting={submitting}
            checkoutError={checkoutError}
            resetToken={ticketResetToken}
            onQuantityChange={handleQuantity}
            onRemove={handleRemove}
            onClear={handleClear}
            onSubmit={(input) => void handleCheckout(input)}
          />
        </div>
      </div>

      <Dialog
        open={lastSale !== null}
        onClose={() => setLastSale(null)}
        title="Venta registrada"
        description="El stock se descontó y el movimiento quedó en la caja."
        size="sm"
        footer={
          <Button size="sm" onClick={() => setLastSale(null)} data-autofocus>
            Nueva venta
          </Button>
        }
      >
        {lastSale ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-700/20 bg-emerald-50 px-4 py-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white"
              >
                <Icon name="check" size={20} strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight font-extrabold text-tinta">
                  {lastSale.code}
                </p>
                <p className="text-xs text-tinta/60">
                  {formatDateTime(lastSale.createdAt)}
                  {lastSale.cashier?.fullName ? ` · ${lastSale.cashier.fullName}` : ''}
                </p>
              </div>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-tinta/65">Método de pago</dt>
                <dd className="font-semibold text-tinta">
                  {POS_PAYMENT_LABELS[lastSale.paymentMethod] ?? lastSale.paymentMethod}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-tinta/65">Prendas</dt>
                <dd className="font-semibold tabular-nums text-tinta">
                  {lastSale.items.reduce((total, item) => total + item.quantity, 0)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-dashed border-tinta/15 pt-2">
                <dt className="font-display text-base font-bold text-tinta">Total cobrado</dt>
                <dd className="font-display text-xl font-extrabold tabular-nums text-tinta">
                  {formatCents(toCents(lastSale.total), 'PEN')}
                </dd>
              </div>
              {lastSale.paymentMethod === 'CASH' && lastSale.amountReceived != null ? (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-tinta/65">Efectivo recibido</dt>
                    <dd className="tabular-nums text-tinta">
                      {formatCents(toCents(lastSale.amountReceived), 'PEN')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl bg-emerald-700/10 px-3.5 py-2">
                    <dt className="font-semibold text-emerald-900">Vuelto entregado</dt>
                    <dd className="font-display text-lg font-extrabold tabular-nums text-emerald-900">
                      {formatCents(Math.max(0, lastSaleChangeCents), 'PEN')}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
