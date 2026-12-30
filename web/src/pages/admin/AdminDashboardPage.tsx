import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { EmptyState } from '../../components/admin/EmptyState';
import { SalesDayChart } from '../../components/admin/SalesDayChart';
import { StatCard } from '../../components/admin/StatCard';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { orderCurrency, orderExchangeRate } from '../../components/order/OrderTotals';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Money } from '../../components/ui/Money';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getDashboardStats } from '../../lib/api';
import type { DashboardStats } from '../../lib/types';
import { orderStatusSummary } from '../../logic/admin.ts';
import { toCents } from '../../logic/money.ts';
import {
  ORDER_STATUS_LABELS,
  formatDateTime,
  orderStatusLabel,
  orderStatusTone,
} from '../../logic/order.ts';

function StatValue({ valuePEN }: { valuePEN: number }) {
  return <Money amountCents={toCents(valuePEN)} showSecondary className="tabular-nums" />;
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: 'Panel · Resumen',
    description: 'Resumen de ventas, pedidos e inventario de BenaVente.',
    path: '/admin',
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getDashboardStats()
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((err) => {
        if (!active) return;
        setError(errorMessage(err, 'No pudimos cargar el resumen de la tienda.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const statusSummary = useMemo(
    () => (stats ? orderStatusSummary(stats.ordersByStatus).filter((row) => row.count > 0) : []),
    [stats],
  );
  const revenueWeekPEN = useMemo(
    () => (stats ? stats.salesByDay.reduce((sum, day) => sum + day.revenuePEN, 0) : 0),
    [stats],
  );

  const firstName = user?.fullName.split(' ')[0] ?? 'equipo';

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={`Hola, ${firstName}`}
        description={
          stats
            ? `Así va la tienda al ${formatDateTime(stats.generatedAt)}.`
            : 'Un vistazo rápido a ventas, pedidos e inventario.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            loading={loading}
          >
            <Icon name="refresh" size={15} />
            Actualizar
          </Button>
        }
      />

      {loading && !stats ? (
        <LoadingBlock label="Cargando resumen…" />
      ) : error && !stats ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          <p className="flex items-start gap-2">
            <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
            {error}
          </p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Reintentar
          </Button>
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Ingresos de hoy"
              value={<StatValue valuePEN={stats.kpis.revenueTodayPEN} />}
              hint="Ventas online y POS de hoy"
              icon="banknote"
              tone="accent"
            />
            <StatCard
              label="Ingresos del mes"
              value={<StatValue valuePEN={stats.kpis.revenueMonthPEN} />}
              hint="Mes calendario en curso"
              icon="grid"
            />
            <StatCard
              label="Ventas POS hoy"
              value={stats.kpis.salesTodayCount}
              hint="Tickets registrados en caja"
              icon="receipt"
            />
            <StatCard
              label="Pedidos online hoy"
              value={stats.kpis.todayOrdersCount}
              hint={`${stats.kpis.pendingPaymentOrders} pendientes de pago`}
              icon="bag"
            />
            <StatCard
              label="Pedidos pendientes"
              value={stats.kpis.pendingOrders}
              hint="Pagados, en preparación o en camino"
              icon="package"
              tone={stats.kpis.pendingOrders > 0 ? 'warning' : 'default'}
            />
            <StatCard
              label="Pedidos entregados"
              value={stats.kpis.deliveredOrders}
              hint="Entregados o completados"
              icon="truck"
              tone="success"
            />
            <StatCard
              label="Variantes con stock bajo"
              value={stats.kpis.lowStockCount}
              hint="En o por debajo del mínimo"
              icon="box"
              tone={stats.kpis.lowStockCount > 0 ? 'warning' : 'default'}
            />
            <StatCard
              label="Productos activos"
              value={stats.kpis.activeProducts}
              hint={`${stats.kpis.customersCount} ${
                stats.kpis.customersCount === 1 ? 'cliente registrado' : 'clientes registrados'
              }`}
              icon="tag"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                    Ingresos últimos 7 días
                  </h2>
                  <p className="text-xs text-tinta/60">En soles, incluye pedidos pagados y ventas POS.</p>
                </div>
                <p className="text-sm font-semibold text-tinta">
                  Total:{' '}
                  <Money
                    amountCents={toCents(revenueWeekPEN)}
                    showSecondary={false}
                    className="tabular-nums"
                  />
                </p>
              </div>
              <div className="mt-5">
                <SalesDayChart days={stats.salesByDay} />
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                Pedidos por estado
              </h2>
              <p className="text-xs text-tinta/60">Solo pedidos online de la tienda.</p>
              {statusSummary.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-tinta/15 px-4 py-6 text-center text-sm text-tinta/60">
                  Aún no hay pedidos online registrados.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-2">
                  {statusSummary.map((row) => (
                    <li key={row.status}>
                      <Link
                        to={`/admin/pedidos?estado=${row.status}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-tinta/8 px-3.5 py-2.5 transition-colors hover:border-cobalto/30 hover:bg-cobalto/[0.04]"
                      >
                        <Badge tone={orderStatusTone(row.status)}>
                          {orderStatusLabel(row.status)}
                        </Badge>
                        <span className="font-display text-lg font-extrabold tabular-nums text-tinta">
                          {row.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/admin/pedidos"
                className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'mt-4' })}
              >
                Ver todos los pedidos
                <Icon name="arrowRight" size={15} />
              </Link>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                    Stock bajo
                  </h2>
                  <p className="text-xs text-tinta/60">Variantes que necesitan reposición.</p>
                </div>
                <Link
                  to="/admin/inventario"
                  className="text-xs font-semibold text-cobalto hover:underline"
                >
                  Ir a inventario
                </Link>
              </div>
              {stats.lowStock.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-tinta/15 px-4 py-6 text-center text-sm text-tinta/60">
                  Todo el inventario está por encima del mínimo.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-tinta/8">
                  {stats.lowStock.map((item) => (
                    <li
                      key={item.variantId}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-hueso-dark">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="size-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-tinta">
                            {item.productName}
                          </p>
                          <p className="truncate text-xs text-tinta/60">
                            {item.color} · {item.size} · {item.sku}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <Badge tone={item.stock === 0 ? 'danger' : 'warning'}>
                          {item.stock === 0 ? 'Agotado' : `${item.stock} u.`}
                        </Badge>
                        <p className="mt-1 text-[11px] text-tinta/55">mín. {item.minStock}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="flex flex-col gap-4">
              <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                      Pedidos recientes
                    </h2>
                    <p className="text-xs text-tinta/60">Últimos pedidos online.</p>
                  </div>
                  <Link
                    to="/admin/pedidos"
                    className="text-xs font-semibold text-cobalto hover:underline"
                  >
                    Ver todos
                  </Link>
                </div>
                {stats.recentOrders.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState icon="package" title="Sin pedidos todavía" />
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-tinta/8">
                    {stats.recentOrders.map((order) => (
                      <li key={order.id}>
                        <Link
                          to={`/admin/pedidos/${order.id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-cobalto"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-tinta">
                              {order.code}
                            </p>
                            <p className="truncate text-xs text-tinta/60">
                              {order.customer?.fullName ?? 'Cliente invitado'} ·{' '}
                              {formatDateTime(order.createdAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="text-sm font-semibold tabular-nums text-tinta">
                              <Money
                                amountCents={toCents(order.total)}
                                from={orderCurrency(order) === 'USD' ? 'USD' : 'PEN'}
                                rate={orderExchangeRate(order)}
                                showSecondary={false}
                              />
                            </span>
                            <OrderStatusBadge status={order.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
                      Últimas ventas POS
                    </h2>
                    <p className="text-xs text-tinta/60">Tickets de caja recientes.</p>
                  </div>
                  <Link
                    to="/admin/pos"
                    className="text-xs font-semibold text-cobalto hover:underline"
                  >
                    Abrir POS
                  </Link>
                </div>
                {stats.recentSales.length === 0 ? (
                  <p className="mt-4 rounded-xl border border-dashed border-tinta/15 px-4 py-5 text-center text-sm text-tinta/60">
                    Aún no hay ventas de caja.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-tinta/8">
                    {stats.recentSales.map((sale) => (
                      <li key={sale.id} className="flex items-start justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-tinta">{sale.code}</p>
                          <p className="truncate text-xs text-tinta/60">
                            {sale.items
                              .map((item) => `${item.quantity}× ${item.productName}`)
                              .join(', ')}
                          </p>
                          <p className="text-[11px] text-tinta/50">
                            {formatDateTime(sale.createdAt)}
                            {sale.cashier?.fullName ? ` · ${sale.cashier.fullName}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-tinta">
                          <Money
                            amountCents={toCents(sale.total)}
                            from={sale.currency === 'USD' ? 'USD' : 'PEN'}
                            showSecondary={false}
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          <p className="text-xs text-tinta/50">
            Estados disponibles:{' '}
            {Object.values(ORDER_STATUS_LABELS).join(' · ')}. Los pedidos cancelados reponen stock
            automáticamente.
          </p>
        </>
      ) : null}
    </div>
  );
}
