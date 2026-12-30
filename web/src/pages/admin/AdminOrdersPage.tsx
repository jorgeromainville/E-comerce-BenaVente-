import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { EmptyState } from '../../components/admin/EmptyState';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from '../../components/admin/TableShell';
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge';
import { orderCurrency, orderExchangeRate } from '../../components/order/OrderTotals';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Select, controlClasses } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { Money } from '../../components/ui/Money';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getAdminOrders } from '../../lib/api';
import type { Paginated, Sale } from '../../lib/types';
import { toCents } from '../../logic/money.ts';
import {
  ORDER_STATUS_LABELS,
  countUnits,
  deliveryTypeLabel,
  formatDateTime,
  type SaleStatus,
} from '../../logic/order.ts';

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todos los estados' },
  ...(Object.keys(ORDER_STATUS_LABELS) as SaleStatus[]).map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

export function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('estado') ?? '';
  const status = statusParam in ORDER_STATUS_LABELS ? statusParam : '';
  const deliveryParam = searchParams.get('entrega') ?? '';
  const deliveryType = deliveryParam === 'PICKUP' || deliveryParam === 'DELIVERY' ? deliveryParam : '';
  const query = searchParams.get('q') ?? '';
  const rawPage = Number.parseInt(searchParams.get('pagina') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchText, setSearchText] = useState(query);
  const [data, setData] = useState<Paginated<Sale> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: 'Panel · Pedidos',
    description: 'Gestiona los pedidos online de BenaVente y su cumplimiento.',
    path: '/admin/pedidos',
    noindex: true,
  });

  useEffect(() => {
    setSearchText(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getAdminOrders({
      page,
      limit: PAGE_SIZE,
      status: status || undefined,
      deliveryType: deliveryType || undefined,
      search: query || undefined,
    })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(errorMessage(err, 'No pudimos cargar los pedidos. Inténtalo otra vez.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, deliveryType, query, reloadKey]);

  function patchParams(patch: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    if (!data) return;
    if (page > 1 && data.meta.totalPages >= 1 && page > data.meta.totalPages) {
      patchParams({ pagina: data.meta.totalPages === 1 ? '' : String(data.meta.totalPages) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    patchParams({ q: searchText.trim(), pagina: '' });
  }

  const hasFilters = Boolean(status || deliveryType || query);
  const items = data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Pedidos"
        description="Pedidos online de la tienda: revisa el pago, prepara, despacha y entrega. Los cancelados reponen stock automáticamente."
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

      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_13rem_13rem_auto]"
        role="search"
        aria-label="Filtrar pedidos"
      >
        <div className="relative">
          <label htmlFor="orders-search" className="sr-only">
            Buscar pedidos
          </label>
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/45"
          />
          <input
            id="orders-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Código, cliente o correo…"
            className={`${controlClasses} pl-10`}
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor="orders-status" className="sr-only">
            Estado del pedido
          </label>
          <Select
            id="orders-status"
            value={status}
            onChange={(event) => patchParams({ estado: event.target.value, pagina: '' })}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="orders-delivery" className="sr-only">
            Tipo de entrega
          </label>
          <Select
            id="orders-delivery"
            value={deliveryType}
            onChange={(event) => patchParams({ entrega: event.target.value, pagina: '' })}
          >
            <option value="">Toda entrega</option>
            <option value="DELIVERY">Delivery</option>
            <option value="PICKUP">Recojo en tienda</option>
          </Select>
        </div>

        <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" size="md" className="flex-1 xl:flex-none">
            Buscar
          </Button>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                setSearchText('');
                setSearchParams(new URLSearchParams(), { replace: true });
              }}
            >
              Limpiar
            </Button>
          ) : null}
        </div>
      </form>

      {loading && !data ? (
        <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
          <LoadingBlock label="Cargando pedidos…" />
        </div>
      ) : error ? (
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
      ) : items.length === 0 ? (
        <EmptyState
          icon="package"
          title="No hay pedidos con estos filtros"
          description={
            hasFilters
              ? 'Prueba con otro estado, tipo de entrega o término de búsqueda.'
              : 'Cuando alguien compre en la tienda, el pedido aparecerá aquí.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchText('');
                  setSearchParams(new URLSearchParams(), { replace: true });
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={`flex flex-col gap-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <TableShell label="Pedidos online" minWidth="min-w-[880px]">
            <thead>
              <tr>
                <th className={TH_CLASS}>Pedido</th>
                <th className={TH_CLASS}>Cliente</th>
                <th className={TH_CLASS}>Entrega</th>
                <th className={TH_CLASS}>Ítems</th>
                <th className={TH_CLASS}>Total</th>
                <th className={TH_CLASS}>Estado</th>
                <th className={TH_CLASS}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((order) => {
                const units = countUnits(order.items ?? []);
                return (
                  <tr key={order.id} className={TR_CLASS}>
                    <td className={TD_CLASS}>
                      <Link
                        to={`/admin/pedidos/${order.id}`}
                        className="font-semibold text-tinta hover:text-cobalto hover:underline"
                      >
                        {order.code}
                      </Link>
                      <p className="mt-0.5 text-xs text-tinta/55">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </td>
                    <td className={TD_CLASS}>
                      <p className="font-medium text-tinta">
                        {order.customer?.fullName ?? 'Cliente invitado'}
                      </p>
                      {order.customer?.email ? (
                        <p className="mt-0.5 text-xs text-tinta/55">{order.customer.email}</p>
                      ) : null}
                    </td>
                    <td className={TD_CLASS}>
                      <span className="inline-flex items-center gap-1.5 text-tinta/80">
                        <Icon
                          name={order.deliveryType === 'PICKUP' ? 'store' : 'truck'}
                          size={15}
                          className="text-cobalto"
                        />
                        {deliveryTypeLabel(order.deliveryType)}
                      </span>
                    </td>
                    <td className={`${TD_CLASS} tabular-nums text-tinta/80`}>
                      {units} {units === 1 ? 'prenda' : 'prendas'}
                    </td>
                    <td className={`${TD_CLASS} font-semibold whitespace-nowrap text-tinta`}>
                      <Money
                        amountCents={toCents(order.total)}
                        from={orderCurrency(order)}
                        rate={orderExchangeRate(order)}
                        showSecondary={false}
                      />
                    </td>
                    <td className={TD_CLASS}>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <Link
                        to={`/admin/pedidos/${order.id}`}
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                        aria-label={`Ver pedido ${order.code}`}
                      >
                        Gestionar
                        <Icon name="arrowRight" size={14} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>

          {data ? (
            <AdminPagination
              meta={data.meta}
              disabled={loading}
              onPage={(nextPage) => patchParams({ pagina: nextPage <= 1 ? '' : String(nextPage) })}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
