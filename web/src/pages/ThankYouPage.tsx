import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { MockpayPanel } from '../components/order/MockpayPanel';
import { OrderStatusTimeline } from '../components/order/OrderStatusTimeline';
import { OrderSummaryCard } from '../components/order/OrderSummaryCard';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button, buttonStyles } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { LoadingBlock } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSeo } from '../hooks/useSeo';
import { errorMessage, getOrder, isApiError } from '../lib/api';
import type { Sale } from '../lib/types';
import { countUnits, orderStatusLabel, orderStatusTone } from '../logic/order.ts';

export function ThankYouPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const { user, initializing } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: '¡Gracias por tu compra!',
    description: 'Resumen y estado de tu pedido en BenaVente.',
    path: `/checkout/gracias/${orderId}`,
    noindex: true,
  });

  const reloadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const fresh = await getOrder(orderId);
      setOrder(fresh);
      setError(null);
    } catch (err) {
      setError(
        isApiError(err) && (err.statusCode === 404 || err.statusCode === 403)
          ? 'No pudimos encontrar este pedido en tu cuenta.'
          : errorMessage(err, 'No pudimos cargar tu pedido. Inténtalo otra vez.'),
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (initializing || !user) return;
    let active = true;
    setLoading(true);
    setError(null);
    getOrder(orderId)
      .then((fresh) => {
        if (active) setOrder(fresh);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          isApiError(err) && (err.statusCode === 404 || err.statusCode === 403)
            ? 'No pudimos encontrar este pedido en tu cuenta.'
            : errorMessage(err, 'No pudimos cargar tu pedido. Inténtalo otra vez.'),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, user, initializing, reloadKey]);

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
        <LoadingBlock label="Cargando tu pedido…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(`/checkout/gracias/${orderId}`)}`} replace />;
  }

  if (loading && !order) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
        <LoadingBlock label="Cargando tu pedido…" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-20 text-center sm:px-8">
        <span className="flex size-16 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Icon name="alert" size={28} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
          No pudimos mostrar tu pedido
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-tinta/70 sm:text-base">
          {error ?? 'Inténtalo otra vez desde tu cuenta.'}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
          <Link to="/cuenta/pedidos" className={buttonStyles({ variant: 'secondary' })}>
            Ir a mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  const paid = order.status === 'PAID';
  const pending = order.status === 'PENDING_PAYMENT';
  const cancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED';

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 lg:py-14">
      <section className="relative overflow-hidden rounded-[2rem] border border-tinta/10 bg-[#fffdf8] px-6 py-9 text-center sm:px-10 sm:py-11">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-20 left-1/2 size-56 -translate-x-1/2 rounded-full blur-3xl ${
            paid ? 'bg-emerald-400/20' : pending ? 'bg-amber-300/25' : 'bg-red-300/20'
          }`}
        />
        <div className="relative">
          <span
            className={`mx-auto flex size-16 items-center justify-center rounded-full ${
              paid
                ? 'bg-emerald-700 text-white'
                : pending
                  ? 'bg-amber-400 text-tinta'
                  : 'bg-red-700 text-white'
            }`}
          >
            <Icon name={paid ? 'check' : pending ? 'clock' : 'alert'} size={30} strokeWidth={2.2} />
          </span>

          <p className="mt-5 text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
            Pedido {order.code}
          </p>
          <h1 className="mt-2 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.03em] text-tinta sm:text-5xl">
            {paid
              ? '¡Gracias por tu compra!'
              : pending
                ? 'Tu pedido está pendiente de pago'
                : `Tu pedido está ${orderStatusLabel(order.status).toLowerCase()}`}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-tinta/70 sm:text-base">
            {paid
              ? 'MockPay confirmó tu pago de prueba. Tu pedido está confirmado y pronto empezaremos a prepararlo.'
              : pending
                ? 'Tu pedido está confirmado cuando MockPay nos confirme el pago. Puedes completar el pago de prueba ahora mismo.'
                : 'Si tienes dudas sobre este pedido, escríbenos y te ayudamos.'}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Badge tone={orderStatusTone(order.status) as BadgeTone}>
              {orderStatusLabel(order.status)}
            </Badge>
            <span className="text-xs text-tinta/55">
              {countUnits(order.items)} {countUnits(order.items) === 1 ? 'prenda' : 'prendas'} ·{' '}
              {order.deliveryType === 'PICKUP' ? 'Recojo en tienda' : 'Envío a domicilio'}
            </span>
          </div>
        </div>
      </section>

      {pending ? (
        <div className="mt-6">
          <MockpayPanel
            order={order}
            onUpdate={(fresh) => setOrder(fresh)}
            onPaid={() => {
              toast.success('¡Pago confirmado!');
              void reloadOrder();
            }}
          />
        </div>
      ) : null}

      {!pending && !cancelled ? (
        <section className="mt-6 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="thanks-tracking-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="thanks-tracking-title" className="font-display text-xl font-bold tracking-tight text-tinta">
              Seguimiento de tu pedido
            </h2>
            <Link
              to={`/cuenta/pedidos/${order.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalto underline-offset-2 hover:underline"
            >
              Ver detalle
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>
          <div className="mt-5">
            <OrderStatusTimeline order={order} />
          </div>
        </section>
      ) : null}

      <div className="mt-6">
        <OrderSummaryCard order={order} />
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link to="/cuenta/pedidos" className={buttonStyles({ size: 'lg' })}>
          <Icon name="package" size={18} />
          Ver mis pedidos
        </Link>
        <Link to="/tienda" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
          Seguir comprando
          <Icon name="arrowRight" size={18} />
        </Link>
      </div>
    </div>
  );
}
