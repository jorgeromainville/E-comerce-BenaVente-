import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { MockpayPanel } from '../../components/order/MockpayPanel';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { OrderStatusTimeline } from '../../components/order/OrderStatusTimeline';
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Textarea } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import { cancelOrder, errorMessage, getOrder, isApiError } from '../../lib/api';
import type { Sale } from '../../lib/types';
import {
  canCustomerCancel,
  canPayOrder,
  formatDateTime,
  orderStatusLabel,
} from '../../logic/order.ts';

export function OrderDetailPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const location = useLocation();
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();

  const [order, setOrder] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useSeo({
    title: order ? `Pedido ${order.code}` : 'Detalle del pedido',
    description: 'Detalle, línea de tiempo y acciones de tu pedido en BenaVente.',
    path: `/cuenta/pedidos/${orderId}`,
    noindex: true,
  });

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const fresh = await getOrder(orderId);
      setOrder(fresh);
    } catch (err) {
      setOrder(null);
      if (isApiError(err) && (err.statusCode === 404 || err.statusCode === 403)) {
        setError('No encontramos este pedido en tu cuenta. Puede que el enlace sea incorrecto o que el pedido pertenezca a otra cuenta.');
      } else {
        setError(errorMessage(err, 'No pudimos cargar tu pedido. Revisa tu conexión e inténtalo otra vez.'));
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder, reloadKey]);

  // Al llegar con #pagar (desde "Pagar ahora") aseguramos el desplazamiento al panel de pago.
  useEffect(() => {
    if (!order || location.hash !== '#pagar') return;
    const timer = window.setTimeout(() => {
      document.getElementById('pagar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [order, location.hash]);

  async function handleCancel() {
    if (!order) return;
    setCancelling(true);
    setCancelError(null);
    try {
      const updated = await cancelOrder(order.id, cancelReason);
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
      toast.success('Cancelamos tu pedido. Si estaba pagado, el reembolso se gestiona en MockPay (sandbox).');
    } catch (err) {
      setCancelError(errorMessage(err, 'No pudimos cancelar el pedido. Inténtalo otra vez.'));
    } finally {
      setCancelling(false);
    }
  }

  if (loading && !order) {
    return (
      <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8]">
        <LoadingBlock label="Cargando tu pedido…" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-14 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Icon name="alert" size={24} />
        </span>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-tinta">
          No pudimos mostrar el pedido
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-tinta/70">{error}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
          <Link to="/cuenta/pedidos" className={buttonStyles({ variant: 'ghost' })}>
            <Icon name="arrowLeft" size={16} />
            Volver a mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  const pending = canPayOrder(order.status);
  const canPay = pending && (user?.role === 'CUSTOMER' || user?.role === 'ADMIN');
  const canCancel = user ? canCustomerCancel(order.status, user.role) : false;
  const cancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED';
  const paid = order.status !== 'PENDING_PAYMENT' && !cancelled;
  const mailSubject = encodeURIComponent(`Consulta sobre mi pedido ${order.code}`);
  const mailBody = encodeURIComponent(
    `Hola BenaVente, tengo una consulta sobre mi pedido ${order.code}.`,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/cuenta/pedidos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta/70 underline-offset-4 transition-colors hover:text-cobalto hover:underline"
        >
          <Icon name="arrowLeft" size={16} />
          Volver a mis pedidos
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          loading={loading}
        >
          <Icon name="refresh" size={15} />
          Actualizar
        </Button>
      </div>

      <header className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
              Pedido
            </p>
            <h2 className="mt-1 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
              {order.code}
            </h2>
            <p className="mt-1.5 text-sm text-tinta/60">
              Creado el {formatDateTime(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} className="px-3 py-1.5 text-xs" />
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-tinta/70">
          {pending
            ? 'Tu pedido está registrado como pendiente de pago. Completa el pago de prueba con MockPay para confirmarlo.'
            : cancelled
              ? `Este pedido está ${orderStatusLabel(order.status).toLowerCase()}. ${order.cancelReason ? `Motivo: ${order.cancelReason}.` : ''}`
              : paid
                ? 'Recibimos tu pago. Te avisaremos cuando tu pedido avance de estado.'
                : orderStatusLabel(order.status)}
        </p>
      </header>

      {canPay ? (
        <div id="pagar" className="scroll-mt-28">
          <MockpayPanel
            order={order}
            autoStart={location.hash === '#pagar'}
            onUpdate={(fresh) => setOrder(fresh)}
            onPaid={() => {
              toast.success('¡Pago confirmado! Tu pedido ya está pagado.');
              void loadOrder();
            }}
          />
        </div>
      ) : null}

      <section
        aria-labelledby="order-timeline-title"
        className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6"
      >
        <h3 id="order-timeline-title" className="font-display text-xl font-bold tracking-tight text-tinta">
          Seguimiento
        </h3>
        <div className="mt-5">
          <OrderStatusTimeline order={order} />
        </div>
      </section>

      <OrderSummaryCard order={order} />

      {canCancel ? (
        <section
          aria-labelledby="order-cancel-title"
          className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6"
        >
          <h3 id="order-cancel-title" className="font-display text-xl font-bold tracking-tight text-tinta">
            ¿Necesitas cancelar tu pedido?
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-tinta/70">
            Puedes cancelar sin costo mientras tu pedido esté pendiente de pago o recién pagado
            (antes de que lo preparemos).
            {order.status === 'PAID'
              ? ' Como ya estaba pagado, el stock vuelve a la tienda y el pago se marca como reembolsado en MockPay.'
              : ' Al cancelarlo, las prendas vuelven a estar disponibles en la tienda.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              onClick={() => {
                setCancelError(null);
                setCancelReason('');
                setCancelOpen(true);
              }}
            >
              Cancelar pedido
            </Button>
            <a
              href={`mailto:${settings.storeEmail}?subject=${mailSubject}&body=${mailBody}`}
              className={buttonStyles({ variant: 'ghost' })}
            >
              <Icon name="mail" size={16} />
              Escribir a la tienda
            </a>
          </div>
        </section>
      ) : !pending && !cancelled && user?.role === 'CUSTOMER' ? (
        <p className="flex items-start gap-2 rounded-2xl border border-tinta/10 bg-[#fffdf8] px-4 py-3.5 text-xs leading-relaxed text-tinta/60">
          <Icon name="info" size={15} className="mt-0.5 shrink-0 text-tinta/45" />
          Tu pedido ya está en preparación, así que no se puede cancelar desde la web. Si tienes
          algún problema, escríbenos indicando tu código de pedido.
        </p>
      ) : null}

      <Dialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelling) setCancelOpen(false);
        }}
        title="¿Cancelar este pedido?"
        description={`Pedido ${order.code}. Esta acción no se puede deshacer.`}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Volver
            </Button>
            <Button variant="danger" onClick={() => void handleCancel()} loading={cancelling}>
              Sí, cancelar pedido
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-950">
            <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              {order.status === 'PAID'
                ? 'Tu pedido figura como pagado: al cancelarlo reponemos el stock y el pago pasará a estado reembolsado en MockPay (sandbox).'
                : 'Al cancelarlo liberamos las prendas reservadas para que puedas comprarlas de nuevo más tarde.'}
            </p>
          </div>

          {cancelError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {cancelError}
            </p>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cancel-reason" className="flex items-baseline justify-between gap-2 text-sm font-semibold text-tinta">
              <span>Motivo de cancelación</span>
              <span className="text-xs font-normal text-tinta/60">Opcional</span>
            </label>
            <Textarea
              id="cancel-reason"
              rows={3}
              maxLength={300}
              placeholder="Ej. Cambié de talla, elegí mal la dirección…"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
            />
            <p className="text-right text-[11px] text-tinta/50">{cancelReason.length}/300</p>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
