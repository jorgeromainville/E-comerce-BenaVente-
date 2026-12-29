import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { orderCurrency, orderExchangeRate } from '../../components/order/OrderTotals';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Money } from '../../components/ui/Money';
import { Skeleton } from '../../components/ui/Skeleton';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getMyOrders, isApiError } from '../../lib/api';
import type { Paginated, Sale } from '../../lib/types';
import { buildPageList } from '../../logic/catalog.ts';
import { toCents } from '../../logic/money.ts';
import {
  ORDER_STATUS_LABELS,
  canPayOrder,
  deliveryTypeLabel,
  formatDateTime,
  isStaffRole,
  type SaleStatus,
} from '../../logic/order.ts';
import { useAuth } from '../../context/AuthContext';

const PAGE_SIZE = 5;

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todos' },
  ...(Object.keys(ORDER_STATUS_LABELS) as SaleStatus[]).map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

export function OrdersPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('estado') ?? '';
  const status = statusParam in ORDER_STATUS_LABELS ? statusParam : '';
  const rawPage = Number.parseInt(searchParams.get('pagina') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [data, setData] = useState<Paginated<Sale> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: 'Mis pedidos',
    description: 'Revisa el estado y el detalle de tus pedidos en BenaVente.',
    path: '/cuenta/pedidos',
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getMyOrders({ page, limit: PAGE_SIZE, status: status || undefined })
      .then((result) => {
        if (!active) return;
        setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(
          errorMessage(
            err,
            isApiError(err) && err.statusCode === 403
              ? 'Tu cuenta no tiene acceso a pedidos online.'
              : 'No pudimos cargar tus pedidos. Revisa tu conexión e inténtalo otra vez.',
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, reloadKey]);

  // Si la página pedida quedó fuera de rango, corrige a la última disponible.
  useEffect(() => {
    if (!data) return;
    if (page > 1 && data.meta.totalPages >= 1 && page > data.meta.totalPages) {
      patchParams({ pagina: data.meta.totalPages === 1 ? '' : String(data.meta.totalPages) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  function patchParams(patch: { estado?: string; pagina?: string }) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  const items = data?.items ?? [];
  const meta = data?.meta;
  const pageList = useMemo(
    () => (meta && meta.totalPages > 1 ? buildPageList(meta.page, meta.totalPages) : []),
    [meta],
  );

  const staff = user ? isStaffRole(user.role) : false;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Tu historial</p>
          <h2 className="mt-1 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
            Mis pedidos
          </h2>
        </div>
        {meta && !loading ? (
          <p className="text-sm text-tinta/60" aria-live="polite">
            {meta.total === 0
              ? 'Sin pedidos'
              : `${meta.total} ${meta.total === 1 ? 'pedido' : 'pedidos'} en total`}
          </p>
        ) : null}
      </div>

      <div
        className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        role="group"
        aria-label="Filtrar pedidos por estado"
      >
        {STATUS_FILTERS.map((filter) => {
          const active = status === filter.value;
          return (
            <button
              key={filter.value || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => patchParams({ estado: filter.value, pagina: '' })}
              className={`min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-tinta bg-tinta text-hueso'
                  : 'border-tinta/20 bg-[#fffdf8] text-tinta hover:border-tinta'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700">
            <Icon name="alert" size={22} />
          </span>
          <p className="max-w-md text-sm leading-relaxed text-tinta/75">{error}</p>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
        </div>
      ) : loading && !data ? (
        <div className="space-y-3" role="status" aria-label="Cargando tus pedidos">
          <Skeleton className="h-36 rounded-[1.5rem]" />
          <Skeleton className="h-36 rounded-[1.5rem]" />
          <Skeleton className="h-36 rounded-[1.5rem]" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
            <Icon name="package" size={24} />
          </span>
          <p className="font-display text-xl font-bold text-tinta">
            {status ? `No tienes pedidos en estado “${ORDER_STATUS_LABELS[status as SaleStatus]}”.` : 'Aún no tienes pedidos.'}
          </p>
          <p className="max-w-md text-sm leading-relaxed text-tinta/65">
            {staff
              ? 'Las cuentas del equipo no realizan pedidos online; esos pedidos se gestionan desde el panel de administración.'
              : status
                ? 'Prueba con otro estado o revisa todos tus pedidos.'
                : 'Cuando hagas tu primera compra en la tienda, aparecerá aquí con su estado y seguimiento.'}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            {status ? (
              <Button variant="secondary" onClick={() => patchParams({ estado: '', pagina: '' })}>
                Ver todos los pedidos
              </Button>
            ) : (
              <Link to="/tienda" className={buttonStyles()}>
                Ir a la tienda
                <Icon name="arrowRight" size={16} />
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">
              {error}
            </p>
          ) : null}

          <ul className={`space-y-3.5 transition-opacity ${loading ? 'opacity-55' : 'opacity-100'}`} aria-busy={loading || undefined}>
            {items.map((order) => {
              const from = orderCurrency(order);
              const rate = orderExchangeRate(order);
              const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const preview = order.items
                .slice(0, 3)
                .map((item) => `${item.productName} × ${item.quantity}`)
                .join(' · ');
              const more = order.items.length > 3 ? ` · +${order.items.length - 3} más` : '';
              return (
                <li key={order.id}>
                  <article className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 transition-colors hover:border-tinta/25 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold tracking-tight text-tinta">
                            {order.code}
                          </h3>
                          <OrderStatusBadge status={order.status} />
                        </div>
                        <p className="mt-1 text-xs text-tinta/60">
                          {formatDateTime(order.createdAt)} · {deliveryTypeLabel(order.deliveryType)}
                        </p>
                      </div>
                      <div className="text-right">
                        <Money
                          amountCents={toCents(order.total)}
                          from={from}
                          rate={rate}
                          inline={false}
                          showSecondary={false}
                          className="font-display text-xl leading-tight font-extrabold text-tinta"
                        />
                        <p className="text-[11px] text-tinta/55">
                          {itemCount} {itemCount === 1 ? 'prenda' : 'prendas'}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-tinta/70">
                      {preview}
                      {more}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-tinta/8 pt-4">
                      <Link
                        to={`/cuenta/pedidos/${order.id}`}
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        Ver detalle
                        <Icon name="arrowRight" size={15} />
                      </Link>
                      {canPayOrder(order.status) ? (
                        <Link
                          to={`/cuenta/pedidos/${order.id}#pagar`}
                          className={buttonStyles({ size: 'sm' })}
                        >
                          <Icon name="card" size={15} />
                          Pagar ahora
                        </Link>
                      ) : null}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>

          {meta && pageList.length > 0 ? (
            <nav aria-label="Paginación de pedidos" className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
              <button
                type="button"
                onClick={() => patchParams({ pagina: meta.page - 1 <= 1 ? '' : String(meta.page - 1) })}
                disabled={meta.page <= 1}
                className="inline-flex size-10 items-center justify-center rounded-full border border-tinta/15 text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso disabled:pointer-events-none disabled:opacity-35"
                aria-label="Página anterior"
              >
                <Icon name="arrowLeft" size={17} />
              </button>
              {pageList.map((token, index) =>
                token === 'ellipsis' ? (
                  <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-tinta/45" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    key={token}
                    type="button"
                    onClick={() => patchParams({ pagina: token <= 1 ? '' : String(token) })}
                    aria-current={token === meta.page ? 'page' : undefined}
                    aria-label={`Página ${token}`}
                    className={`inline-flex size-10 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      token === meta.page
                        ? 'bg-tinta text-hueso'
                        : 'border border-tinta/15 text-tinta hover:border-tinta'
                    }`}
                  >
                    {token}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => patchParams({ pagina: String(meta.page + 1) })}
                disabled={meta.page >= meta.totalPages}
                className="inline-flex size-10 items-center justify-center rounded-full border border-tinta/15 text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso disabled:pointer-events-none disabled:opacity-35"
                aria-label="Página siguiente"
              >
                <Icon name="arrowRight" size={17} />
              </button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
