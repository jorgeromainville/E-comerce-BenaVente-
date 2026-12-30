import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { OrderStatusTimeline } from '../../components/order/OrderStatusTimeline';
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Textarea } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import { cancelOrder, errorMessage, getOrder, isApiError, updateShipment } from '../../lib/api';
import type { Sale } from '../../lib/types';
import { canStaffCancel, nextOrderAction, type OrderAction } from '../../logic/admin.ts';
import { deliveryTypeLabel, formatDateTime, orderStatusLabel } from '../../logic/order.ts';

export function AdminOrderDetailPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const toast = useToast();

  const [order, setOrder] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState<OrderAction | null>(null);
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [confirmingAction, setConfirmingAction] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useSeo({
    title: order ? `Pedido ${order.code}` : 'Pedido',
    description: 'Gestión y seguimiento del pedido en el panel de BenaVente.',
    path: `/admin/pedidos/${orderId}`,
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getOrder(orderId)
      .then((fresh) => {
        if (active) setOrder(fresh);
      })
      .catch((err) => {
        if (!active) return;
        setOrder(null);
        if (isApiError(err) && err.statusCode === 404) {
          setError('No encontramos este pedido online. Puede que el enlace sea incorrecto o que sea una venta de caja (revísala en el punto de venta).');
        } else {
          setError(errorMessage(err, 'No pudimos cargar el pedido. Inténtalo otra vez.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, reloadKey]);

  const refreshOrder = useCallback(async () => {
    try {
      const fresh = await getOrder(orderId);
      setOrder(fresh);
    } catch {
      setReloadKey((key) => key + 1);
    }
  }, [orderId]);

  async function runShipment(next: OrderAction, tracking?: string) {
    if (!order) return;
    setConfirmingAction(true);
    setActionError(null);
    try {
      await updateShipment(order.id, {
        status: next.status,
        ...(tracking ? { trackingCode: tracking } : {}),
      });
      setAction(null);
      setTrackingCode('');
      setTrackingError(null);
      toast.success(next.successMessage);
      await refreshOrder();
    } catch (err) {
      const message = errorMessage(err, 'No pudimos actualizar el pedido. Inténtalo otra vez.');
      if (tracking) setTrackingError(message);
      else setActionError(message);
    } finally {
      setConfirmingAction(false);
    }
  }

  function handleTrackingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action) return;
    const code = trackingCode.trim();
    if (code.length < 2) {
      setTrackingError(
        action.trackingLabel === 'Código de recojo'
          ? 'Ingresa el código o referencia de recojo.'
          : 'Ingresa el código de seguimiento del envío.',
      );
      return;
    }
    setTrackingError(null);
    void runShipment(action, code);
  }

  async function handleCancel() {
    if (!order) return;
    setCancelling(true);
    setActionError(null);
    try {
      await cancelOrder(order.id, cancelReason.trim() || undefined);
      setCancelOpen(false);
      setCancelReason('');
      toast.success('El pedido se canceló y el stock volvió al inventario.');
      await refreshOrder();
    } catch (err) {
      setActionError(errorMessage(err, 'No pudimos cancelar el pedido. Inténtalo otra vez.'));
    } finally {
      setCancelling(false);
    }
  }

  if (loading && !order) {
    return (
      <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8]">
        <LoadingBlock label="Cargando pedido…" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-14 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Icon name="alert" size={24} />
        </span>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-tinta">
          No pudimos mostrar el pedido
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-tinta/70">{error}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
          <Link to="/admin/pedidos" className={buttonStyles({ variant: 'ghost' })}>
            <Icon name="arrowLeft" size={16} />
            Volver a pedidos
          </Link>
        </div>
      </div>
    );
  }

  const next = nextOrderAction(order.status, order.deliveryType);
  const cancellable = canStaffCancel(order.status);
  const final = ['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status);

  function openAction() {
    if (!next) return;
    setActionError(null);
    if (next.requiresTracking) {
      setTrackingCode('');
      setTrackingError(null);
      setAction(next);
    } else {
      void runShipment(next);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/pedidos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta/70 underline-offset-4 transition-colors hover:text-cobalto hover:underline"
        >
          <Icon name="arrowLeft" size={16} />
          Volver a pedidos
        </Link>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          loading={loading}
        >
          <Icon name="refresh" size={15} />
          Actualizar
        </Button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
            Pedido online
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
              {order.code}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-tinta/60">
            Creado el {formatDateTime(order.createdAt)} · {deliveryTypeLabel(order.deliveryType)}
          </p>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
          {actionError}
        </div>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
                  Estado y seguimiento
                </h2>
                <p className="mt-0.5 text-xs text-tinta/55">
                  Flujo del pedido e historial de cambios.
                </p>
              </div>
              {order.trackingCode ? (
                <span className="rounded-full bg-cobalto/10 px-3 py-1 text-xs font-semibold text-cobalto-dark">
                  Código: {order.trackingCode}
                </span>
              ) : null}
            </div>
            <div className="mt-5">
              <OrderStatusTimeline order={order} />
            </div>
          </section>

          <OrderSummaryCard order={order} />
        </div>

        <div className="flex flex-col gap-5">
          <section className="rounded-[1.5rem] border border-cobalto/20 bg-cobalto/[0.04] p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
              Acciones del pedido
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-tinta/65">
              Estado actual: <strong>{orderStatusLabel(order.status)}</strong>.
            </p>

            {final ? (
              <p className="mt-4 rounded-xl border border-dashed border-tinta/15 bg-[#fffdf8]/70 px-4 py-3 text-sm text-tinta/65">
                {order.status === 'CANCELLED'
                  ? 'Este pedido está cancelado. Su stock ya fue repuesto.'
                  : 'Este pedido está cerrado y no tiene más acciones de cumplimiento.'}
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2.5">
                {next ? (
                  <>
                    <Button onClick={openAction} loading={confirmingAction && !action}>
                      {next.label}
                      <Icon name="arrowRight" size={16} />
                    </Button>
                    <p className="text-xs leading-relaxed text-tinta/60">
                      {next.requiresTracking
                        ? `${order.deliveryType === 'PICKUP' ? 'El recojo' : 'El envío'} requiere un código antes de avanzar.`
                        : 'La acción queda registrada en el historial del pedido.'}
                    </p>
                  </>
                ) : order.status === 'PENDING_PAYMENT' ? (
                  <p className="text-sm leading-relaxed text-tinta/65">
                    Este pedido aún no está pagado. Cuando MockPay confirme el pago podrás iniciar la
                    preparación; si no se paga, puedes cancelarlo para liberar stock.
                  </p>
                ) : null}

                {cancellable ? (
                  <Button
                    variant="ghost"
                    className="text-red-700 hover:bg-red-50"
                    onClick={() => {
                      setActionError(null);
                      setCancelOpen(true);
                    }}
                  >
                    Cancelar pedido
                  </Button>
                ) : (
                  <p className="text-xs leading-relaxed text-tinta/55">
                    El pedido ya salió a ruta o fue entregado, por lo que no puede cancelarse desde
                    el panel.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-tinta">Cliente</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-bold tracking-[0.12em] text-tinta/50 uppercase">
                  Nombre
                </dt>
                <dd className="mt-0.5 font-semibold text-tinta">
                  {order.customer?.fullName ?? 'Cliente invitado'}
                </dd>
              </div>
              {order.customer?.email ? (
                <div>
                  <dt className="text-xs font-bold tracking-[0.12em] text-tinta/50 uppercase">
                    Correo
                  </dt>
                  <dd className="mt-0.5 break-all text-tinta/80">
                    <a
                      href={`mailto:${order.customer.email}`}
                      className="hover:text-cobalto hover:underline"
                    >
                      {order.customer.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {order.contactPhone || order.customer?.phone ? (
                <div>
                  <dt className="text-xs font-bold tracking-[0.12em] text-tinta/50 uppercase">
                    Teléfono
                  </dt>
                  <dd className="mt-0.5 text-tinta/80">
                    {order.contactPhone ?? order.customer?.phone}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-bold tracking-[0.12em] text-tinta/50 uppercase">
                  {order.deliveryType === 'PICKUP' ? 'Recojo' : 'Entrega'}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-tinta/80">
                  {order.deliveryType === 'PICKUP'
                    ? 'Recojo en tienda'
                    : (order.deliveryAddress ?? 'Sin dirección registrada')}
                  {order.deliveryReference ? (
                    <span className="mt-1 block text-xs text-tinta/60">
                      Ref: {order.deliveryReference}
                    </span>
                  ) : null}
                </dd>
              </div>
              {order.notes ? (
                <div>
                  <dt className="text-xs font-bold tracking-[0.12em] text-tinta/50 uppercase">
                    Notas del pedido
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-tinta/80">{order.notes}</dd>
                </div>
              ) : null}
            </dl>
          </section>
        </div>
      </div>

      <Dialog
        open={action !== null}
        onClose={() => {
          if (confirmingAction) return;
          setAction(null);
          setTrackingError(null);
        }}
        title={action?.requiresTracking ? action.trackingLabel ?? 'Código' : 'Acción'}
        description={
          action?.trackingLabel === 'Código de recojo'
            ? 'Indica el código con el que el cliente recogerá su pedido en tienda.'
            : 'Indica el código de seguimiento para que el cliente pueda rastrear su envío.'
        }
        size="sm"
      >
        <form onSubmit={handleTrackingSubmit} className="flex flex-col gap-4" noValidate>
          <Field
            label={action?.trackingLabel ?? 'Código de seguimiento'}
            htmlFor="order-tracking-code"
            error={trackingError ?? undefined}
          >
            <Input
              id="order-tracking-code"
              value={trackingCode}
              onChange={(event) => setTrackingCode(event.target.value)}
              placeholder={action?.trackingPlaceholder ?? 'Ej. OLVA-123456'}
              invalid={Boolean(trackingError)}
              maxLength={80}
              data-autofocus
              autoComplete="off"
            />
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAction(null);
                setTrackingError(null);
              }}
              disabled={confirmingAction}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" loading={confirmingAction}>
              {action?.label ?? 'Confirmar'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelling) setCancelOpen(false);
        }}
        title="Cancelar pedido"
        description={`El pedido ${order.code} pasará a cancelado y las prendas volverán al inventario.`}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCancelOpen(false)}
              disabled={cancelling}
            >
              Volver
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleCancel()} loading={cancelling}>
              Cancelar pedido
            </Button>
          </>
        }
      >
        <Field label="Motivo de cancelación" htmlFor="cancel-reason" optional>
          <Textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="Ej. El cliente pidió anularlo o no se completó el pago."
            maxLength={300}
            rows={3}
          />
        </Field>
        {order.paymentMethod === 'ONLINE' &&
        order.status !== 'PENDING_PAYMENT' ? (
          <p className="mt-3 text-xs leading-relaxed text-tinta/60">
            Si el pedido estaba pagado con MockPay, el reembolso queda registrado en la pasarela de
            prueba.
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}
