import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Icon, type IconName } from '../../components/ui/Icon';
import { Money } from '../../components/ui/Money';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getAddresses, getMyOrders } from '../../lib/api';
import type { Address, Paginated, Sale } from '../../lib/types';
import { formatDateTime, isStaffRole, roleLabel } from '../../logic/order.ts';
import { orderCurrency, orderExchangeRate } from '../../components/order/OrderTotals';
import { toCents } from '../../logic/money.ts';

interface OverviewData {
  orders: Paginated<Sale> | null;
  paidCount: number | null;
  addresses: Address[];
  ordersError: string | null;
  addressesError: string | null;
}

export function AccountOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: 'Mi cuenta',
    description: 'Resumen de tu cuenta en BenaVente: pedidos recientes y direcciones guardadas.',
    path: '/cuenta',
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setData(null);
    Promise.allSettled([
      getMyOrders({ page: 1, limit: 3 }),
      getMyOrders({ page: 1, limit: 1, status: 'PAID' }),
      getAddresses(),
    ]).then((results) => {
      if (!active) return;
      const [ordersResult, paidResult, addressesResult] = results;
      setData({
        orders: ordersResult.status === 'fulfilled' ? ordersResult.value : null,
        paidCount: paidResult.status === 'fulfilled' ? paidResult.value.meta.total : null,
        addresses: addressesResult.status === 'fulfilled' ? addressesResult.value : [],
        ordersError:
          ordersResult.status === 'rejected'
            ? errorMessage(ordersResult.reason, 'No pudimos cargar tus pedidos.')
            : null,
        addressesError:
          addressesResult.status === 'rejected'
            ? errorMessage(addressesResult.reason, 'No pudimos cargar tus direcciones.')
            : null,
      });
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (!user) return null;

  const firstName = user.fullName.split(/\s+/)[0] ?? user.fullName;
  const staff = isStaffRole(user.role);
  const orders = data?.orders;
  const recentOrders = orders?.items ?? [];
  const defaultAddress = data?.addresses.find((address) => address.isDefault) ?? data?.addresses[0];

  const stats: Array<{ label: string; value: string; icon: IconName; to: string }> = [
    {
      label: orders?.meta.total === 1 ? 'Pedido en total' : 'Pedidos en total',
      value: orders ? String(orders.meta.total) : '—',
      icon: 'package',
      to: '/cuenta/pedidos',
    },
    {
      label: data?.paidCount === 1 ? 'Pedido pagado' : 'Pedidos pagados',
      value: data && data.paidCount !== null ? String(data.paidCount) : '—',
      icon: 'card',
      to: '/cuenta/pedidos?estado=PAID',
    },
    {
      label: data?.addresses.length === 1 ? 'Dirección guardada' : 'Direcciones guardadas',
      value: data ? String(data.addresses.length) : '—',
      icon: 'mapPin',
      to: '/cuenta/direcciones',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Resumen</p>
        <h2 className="mt-1.5 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
          Hola, {firstName}.
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-tinta/70">
          {staff
            ? `Tu cuenta tiene el rol ${roleLabel(user.role)}. Gestiona pedidos, productos, inventario y ventas desde el panel de la tienda.`
            : 'Desde aquí puedes revisar tus pedidos, seguir su estado y administrar tus direcciones de entrega.'}
        </p>

        {staff ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-cobalto/25 bg-cobalto/[0.05] px-4 py-3 text-sm text-tinta/75">
            <Icon name="info" size={18} className="mt-0.5 shrink-0 text-cobalto" />
            <p className="leading-relaxed">
              Para comprar en la tienda necesitas una cuenta de cliente. Las compras con cuentas
              del equipo se gestionan desde el punto de venta (POS).
            </p>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/tienda" className={buttonStyles({ size: 'md' })}>
            <Icon name="bag" size={17} />
            Ir a la tienda
          </Link>
          <Link to="/cuenta/pedidos" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
            Ver mis pedidos
          </Link>
        </div>
      </section>

      <section aria-label="Indicadores de tu cuenta" className="grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="group rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-4 transition-colors hover:border-cobalto/40 sm:p-5"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-cobalto/10 text-cobalto">
              <Icon name={stat.icon} size={19} />
            </span>
            <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-tinta">
              {stat.value}
            </p>
            <p className="mt-0.5 text-xs font-medium text-tinta/60">{stat.label}</p>
          </Link>
        ))}
      </section>

      <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="overview-orders-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="overview-orders-title" className="font-display text-xl font-bold tracking-tight text-tinta">
            Pedidos recientes
          </h2>
          <Link
            to="/cuenta/pedidos"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalto underline-offset-2 hover:underline"
          >
            Ver todos
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>

        {!data ? (
          <div className="mt-4 space-y-3" role="status" aria-label="Cargando pedidos recientes">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        ) : data.ordersError ? (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
            <p>{data.ordersError}</p>
            <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              <Icon name="refresh" size={15} />
              Reintentar
            </Button>
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-tinta/20 px-4 py-8 text-center">
            <p className="font-display text-lg font-bold text-tinta">Aún no tienes pedidos.</p>
            <p className="mt-1 text-sm text-tinta/65">
              Cuando hagas tu primera compra, aparecerá aquí con su estado y seguimiento.
            </p>
            <Link to="/tienda" className={buttonStyles({ className: 'mt-4' })}>
              Explorar la tienda
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-tinta/8">
            {recentOrders.map((order) => {
              const from = orderCurrency(order);
              const rate = orderExchangeRate(order);
              const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/cuenta/pedidos/${order.id}`}
                        className="font-display text-base font-bold text-tinta hover:text-cobalto"
                      >
                        {order.code}
                      </Link>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-xs text-tinta/60">
                      {formatDateTime(order.createdAt)} · {itemCount}{' '}
                      {itemCount === 1 ? 'prenda' : 'prendas'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Money
                      amountCents={toCents(order.total)}
                      from={from}
                      rate={rate}
                      showSecondary={false}
                      className="font-display text-base font-bold text-tinta"
                    />
                    <Link
                      to={`/cuenta/pedidos/${order.id}`}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-tinta/15 text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso"
                      aria-label={`Ver detalle del pedido ${order.code}`}
                    >
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="overview-address-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="overview-address-title" className="font-display text-xl font-bold tracking-tight text-tinta">
            Tu dirección principal
          </h2>
          <Link
            to="/cuenta/direcciones"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalto underline-offset-2 hover:underline"
          >
            Administrar direcciones
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>

        {!data ? (
          <Skeleton className="mt-4 h-16 rounded-2xl" />
        ) : data.addressesError ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {data.addressesError}
          </p>
        ) : defaultAddress ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-tinta/10 px-4 py-3.5">
            <Icon name="mapPin" size={18} className="mt-0.5 shrink-0 text-cobalto" />
            <div className="min-w-0 text-sm leading-relaxed text-tinta/75">
              <p className="font-display text-base font-bold text-tinta">
                {defaultAddress.label || 'Dirección'}
                {defaultAddress.isDefault ? (
                  <span className="ml-2 rounded-full bg-cobalto/10 px-2 py-0.5 text-[11px] font-semibold text-cobalto-dark">
                    Predeterminada
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5">
                {[
                  defaultAddress.line1,
                  defaultAddress.line2,
                  defaultAddress.district,
                  defaultAddress.city,
                  defaultAddress.region,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p className="mt-0.5 text-xs text-tinta/55">
                {defaultAddress.recipientName} · {defaultAddress.phone}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-dashed border-tinta/20 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-tinta/70">
              Aún no tienes direcciones guardadas. Agrega una para agilizar tu próxima compra.
            </p>
            <Link to="/cuenta/direcciones" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
              <Icon name="plus" size={15} />
              Agregar dirección
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
