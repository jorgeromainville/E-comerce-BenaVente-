import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { EmptyState } from '../../components/admin/EmptyState';
import { InventoryAdjustDialog } from '../../components/admin/InventoryAdjustDialog';
import { KardexDialog } from '../../components/admin/KardexDialog';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from '../../components/admin/TableShell';
import { Badge, type BadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSeo } from '../../hooks/useSeo';
import {
  errorMessage,
  getAdminProducts,
  getInventoryMovements,
  getLowStock,
} from '../../lib/api';
import type {
  InventoryMovement,
  InventoryMovementType,
  LowStockItem,
  Paginated,
  Product,
} from '../../lib/types';
import {
  inventoryMovementLabel,
  inventoryMovementTone,
} from '../../logic/admin.ts';
import { formatDateTime } from '../../logic/order.ts';

const PAGE_SIZE = 10;

const MOVEMENT_TYPES: InventoryMovementType[] = [
  'PURCHASE',
  'SALE',
  'RETURN',
  'ADJUSTMENT',
  'RESERVATION',
  'RELEASE',
];

type InventoryView = 'stock' | 'movimientos';

export function AdminInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const productFilter = searchParams.get('producto') ?? '';
  const variantParam = searchParams.get('variante') ?? '';
  const adjustParam = searchParams.get('ajustar') === '1';
  const vistaParam = searchParams.get('vista');
  const view: InventoryView =
    vistaParam === 'movimientos' || (vistaParam !== 'stock' && productFilter)
      ? 'movimientos'
      : 'stock';
  const typeParam = searchParams.get('tipo') ?? '';
  const type = MOVEMENT_TYPES.includes(typeParam as InventoryMovementType) ? typeParam : '';
  const rawPage = Number.parseInt(searchParams.get('pagina') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [lowStock, setLowStock] = useState<LowStockItem[] | null>(null);
  const [lowStockError, setLowStockError] = useState<string | null>(null);
  const [movements, setMovements] = useState<Paginated<InventoryMovement> | null>(null);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsError, setMovementsError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustInitial, setAdjustInitial] = useState({ productId: '', variantId: '' });
  const [kardexProductId, setKardexProductId] = useState<string | null>(null);

  useSeo({
    title: 'Panel · Inventario',
    description: 'Stock bajo, movimientos y kárdex del inventario de BenaVente.',
    path: '/admin/inventario',
    noindex: true,
  });

  const patchParams = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (!value) next.delete(key);
        else next.set(key, value);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  // Catálogo completo (hasta 100 productos) para filtros y ajustes.
  useEffect(() => {
    let active = true;
    getAdminProducts({ limit: 100, sort: 'name_asc' })
      .then((result) => {
        if (active) setProducts(result.items);
      })
      .catch(() => {
        // Sin catálogo, los ajustes se pueden abrir desde el stock bajo igualmente.
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Stock bajo.
  useEffect(() => {
    let active = true;
    setLowStockError(null);
    getLowStock()
      .then((result) => {
        if (active) setLowStock(result);
      })
      .catch((err) => {
        if (!active) return;
        setLowStockError(errorMessage(err, 'No pudimos cargar el stock bajo. Inténtalo otra vez.'));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Movimientos (solo cuando la pestaña está visible).
  useEffect(() => {
    if (view !== 'movimientos') return;
    let active = true;
    setMovementsLoading(true);
    setMovementsError(null);
    getInventoryMovements({
      page,
      limit: PAGE_SIZE,
      type: type || undefined,
      productId: productFilter || undefined,
    })
      .then((result) => {
        if (active) setMovements(result);
      })
      .catch((err) => {
        if (!active) return;
        setMovements(null);
        setMovementsError(errorMessage(err, 'No pudimos cargar los movimientos. Inténtalo otra vez.'));
      })
      .finally(() => {
        if (active) setMovementsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view, page, type, productFilter, reloadKey]);

  useEffect(() => {
    if (!movements || view !== 'movimientos') return;
    if (page > 1 && movements.meta.totalPages >= 1 && page > movements.meta.totalPages) {
      patchParams({ pagina: movements.meta.totalPages === 1 ? '' : String(movements.meta.totalPages) });
    }
  }, [movements, page, view, patchParams]);

  // Apertura automática del ajuste desde el detalle de producto (?ajustar=1).
  useEffect(() => {
    if (!adjustParam || !productFilter) return;
    if (products.length === 0) return;
    setAdjustInitial({ productId: productFilter, variantId: variantParam });
    setAdjustOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('ajustar');
    next.delete('variante');
    setSearchParams(next, { replace: true });
  }, [adjustParam, productFilter, variantParam, products.length, searchParams, setSearchParams]);

  function openAdjust(productId = '', variantId = '') {
    setAdjustInitial({ productId, variantId });
    setAdjustOpen(true);
  }

  function changeView(nextView: InventoryView) {
    patchParams({ vista: nextView, pagina: '' });
  }

  const outOfStock = useMemo(
    () => (lowStock ?? []).filter((item) => item.stock === 0).length,
    [lowStock],
  );
  const selectedProduct = useMemo(
    () => products.find((item) => item.id === productFilter) ?? null,
    [products, productFilter],
  );
  const hasMovementFilters = Boolean(type || productFilter);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Inventario"
        description="Controla el stock por variante: revisa alertas, registra compras, devoluciones y ajustes, y consulta el kárdex."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              <Icon name="refresh" size={15} />
              Actualizar
            </Button>
            <Button size="sm" onClick={() => openAdjust(productFilter)}>
              <Icon name="plus" size={16} />
              Ajustar inventario
            </Button>
          </>
        }
      />

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Vistas de inventario"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'stock'}
          onClick={() => changeView('stock')}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
            view === 'stock'
              ? 'bg-tinta text-hueso'
              : 'border border-tinta/15 bg-[#fffdf8] text-tinta/75 hover:border-tinta'
          }`}
        >
          <Icon name="alert" size={15} />
          Stock bajo
          {lowStock !== null ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                view === 'stock' ? 'bg-hueso/20 text-hueso' : 'bg-tinta/8 text-tinta/70'
              }`}
            >
              {lowStock.length}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'movimientos'}
          onClick={() => changeView('movimientos')}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
            view === 'movimientos'
              ? 'bg-tinta text-hueso'
              : 'border border-tinta/15 bg-[#fffdf8] text-tinta/75 hover:border-tinta'
          }`}
        >
          <Icon name="receipt" size={15} />
          Movimientos
        </button>
      </div>

      {view === 'stock' ? (
        lowStockError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800"
          >
            <p className="flex items-start gap-2">
              <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
              {lowStockError}
            </p>
            <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              Reintentar
            </Button>
          </div>
        ) : lowStock === null ? (
          <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
            <LoadingBlock label="Cargando stock bajo…" />
          </div>
        ) : lowStock.length === 0 ? (
          <EmptyState
            icon="box"
            title="Todo el stock está en orden"
            description="Ninguna variante está en o por debajo de su stock mínimo. Cuando alguna baje, aparecerá aquí para reponerla."
          />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-tinta/60" aria-live="polite">
              {lowStock.length} {lowStock.length === 1 ? 'variante necesita' : 'variantes necesitan'}{' '}
              reposición
              {outOfStock > 0 ? ` · ${outOfStock} ${outOfStock === 1 ? 'agotada' : 'agotadas'}` : ''}.
            </p>
            <TableShell label="Variantes con stock bajo" minWidth="min-w-[900px]">
              <thead>
                <tr>
                  <th className={TH_CLASS}>Producto</th>
                  <th className={TH_CLASS}>Variante</th>
                  <th className={TH_CLASS}>Stock</th>
                  <th className={TH_CLASS}>Mínimo</th>
                  <th className={TH_CLASS}>Reservado</th>
                  <th className={TH_CLASS}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((item) => (
                  <tr key={item.variantId} className={TR_CLASS}>
                    <td className={TD_CLASS}>
                      <div className="flex items-center gap-3">
                        <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-hueso-dark">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center text-tinta/35">
                              <Icon name="bag" size={18} />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-tinta">{item.productName}</p>
                          <p className="text-xs text-tinta/55">{item.categoryName}</p>
                        </div>
                      </div>
                    </td>
                    <td className={TD_CLASS}>
                      <p className="font-semibold text-tinta">
                        {item.color} · {item.size}
                      </p>
                      <p className="text-xs text-tinta/55">{item.sku}</p>
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={item.stock === 0 ? 'danger' : 'warning'}>
                        {item.stock === 0 ? 'Agotado' : `${item.stock} u.`}
                      </Badge>
                    </td>
                    <td className={`${TD_CLASS} tabular-nums text-tinta/80`}>{item.minStock}</td>
                    <td className={`${TD_CLASS} tabular-nums text-tinta/70`}>{item.reservedStock}</td>
                    <td className={`${TD_CLASS} text-right`}>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openAdjust(item.productId, item.variantId)}
                        >
                          Ajustar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setKardexProductId(item.productId)}
                        >
                          Kárdex
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div>
              <label
                htmlFor="movements-type"
                className="mb-1.5 block text-xs font-semibold text-tinta/65"
              >
                Tipo de movimiento
              </label>
              <Select
                id="movements-type"
                value={type}
                onChange={(event) => patchParams({ tipo: event.target.value, pagina: '' })}
              >
                <option value="">Todos los tipos</option>
                {MOVEMENT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {inventoryMovementLabel(value)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label
                htmlFor="movements-product"
                className="mb-1.5 block text-xs font-semibold text-tinta/65"
              >
                Producto
              </label>
              <Select
                id="movements-product"
                value={productFilter}
                onChange={(event) => patchParams({ producto: event.target.value, pagina: '' })}
              >
                <option value="">Todos los productos</option>
                {selectedProduct && !products.some((item) => item.id === selectedProduct.id) ? (
                  <option value={selectedProduct.id}>{selectedProduct.name}</option>
                ) : null}
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.sku})
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end gap-2">
              {productFilter ? (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setKardexProductId(productFilter)}
                >
                  Ver kárdex
                </Button>
              ) : null}
              {hasMovementFilters ? (
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => patchParams({ tipo: '', producto: '', pagina: '' })}
                >
                  Limpiar
                </Button>
              ) : null}
            </div>
          </div>

          {movementsError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800"
            >
              <p className="flex items-start gap-2">
                <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
                {movementsError}
              </p>
              <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                Reintentar
              </Button>
            </div>
          ) : movements === null && movementsLoading ? (
            <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
              <LoadingBlock label="Cargando movimientos…" />
            </div>
          ) : movements && movements.items.length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No hay movimientos con estos filtros"
              description="Prueba con otro tipo de movimiento o producto."
              action={
                hasMovementFilters ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => patchParams({ tipo: '', producto: '', pagina: '' })}
                  >
                    Limpiar filtros
                  </Button>
                ) : undefined
              }
            />
          ) : movements ? (
            <div
              className={`flex flex-col gap-3 transition-opacity ${
                movementsLoading ? 'opacity-60' : ''
              }`}
            >
              <TableShell label="Movimientos de inventario" minWidth="min-w-[920px]">
                <thead>
                  <tr>
                    <th className={TH_CLASS}>Fecha</th>
                    <th className={TH_CLASS}>Producto</th>
                    <th className={TH_CLASS}>Tipo</th>
                    <th className={TH_CLASS}>Cantidad</th>
                    <th className={TH_CLASS}>Stock</th>
                    <th className={TH_CLASS}>Responsable</th>
                    <th className={TH_CLASS}>Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.items.map((movement) => (
                    <tr key={movement.id} className={TR_CLASS}>
                      <td className={`${TD_CLASS} text-xs whitespace-nowrap text-tinta/70`}>
                        {formatDateTime(movement.createdAt)}
                      </td>
                      <td className={TD_CLASS}>
                        <p className="font-semibold text-tinta">
                          {movement.product?.name ?? 'Producto'}
                        </p>
                        <p className="text-xs text-tinta/55">
                          {movement.variant
                            ? `${movement.variant.color} · ${movement.variant.size} · ${movement.variant.sku}`
                            : ''}
                        </p>
                      </td>
                      <td className={TD_CLASS}>
                        <Badge tone={inventoryMovementTone(movement.type) as BadgeTone}>
                          {inventoryMovementLabel(movement.type)}
                        </Badge>
                      </td>
                      <td
                        className={`${TD_CLASS} font-bold whitespace-nowrap tabular-nums ${
                          movement.quantity >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {movement.quantity > 0 ? '+' : ''}
                        {movement.quantity}
                      </td>
                      <td className={`${TD_CLASS} text-xs whitespace-nowrap text-tinta/75 tabular-nums`}>
                        {movement.stockBefore} →{' '}
                        <strong className="text-tinta">{movement.stockAfter}</strong>
                      </td>
                      <td className={`${TD_CLASS} text-xs text-tinta/70`}>
                        {movement.user?.fullName ?? 'Sistema'}
                      </td>
                      <td className={`${TD_CLASS} max-w-60 text-xs text-tinta/65`}>
                        {movement.sale?.code ?? movement.reference ? (
                          <p className="truncate font-medium text-tinta/80">
                            {movement.sale?.code ?? movement.reference}
                          </p>
                        ) : null}
                        {movement.note ? (
                          <p className="mt-0.5 line-clamp-2 leading-snug">{movement.note}</p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableShell>

              <AdminPagination
                meta={movements.meta}
                disabled={movementsLoading}
                onPage={(nextPage) =>
                  patchParams({ pagina: nextPage <= 1 ? '' : String(nextPage) })
                }
              />
            </div>
          ) : null}
        </div>
      )}

      <InventoryAdjustDialog
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        products={products}
        initialProductId={adjustInitial.productId}
        initialVariantId={adjustInitial.variantId}
        onAdjusted={() => setReloadKey((key) => key + 1)}
      />

      <KardexDialog
        open={kardexProductId !== null}
        onClose={() => setKardexProductId(null)}
        productId={kardexProductId}
      />
    </div>
  );
}
