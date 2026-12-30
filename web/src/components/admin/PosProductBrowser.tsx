import { useEffect, useState } from 'react';
import { errorMessage, getAdminProducts } from '../../lib/api';
import type { Product } from '../../lib/types';
import { posAvailable, type PosLine } from '../../logic/admin.ts';
import { formatCents, toCents } from '../../logic/money.ts';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { LoadingBlock } from '../ui/Spinner';

interface PosProductBrowserProps {
  onAdd: (item: Omit<PosLine, 'quantity'>) => void;
  ticketQuantities: Record<string, number>;
  refreshToken: number;
  disabled?: boolean;
}

const PAGE_LIMIT = 24;

export function PosProductBrowser({
  onAdd,
  ticketQuantities,
  refreshToken,
  disabled = false,
}: PosProductBrowserProps) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [products, setProducts] = useState<Product[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getAdminProducts({
      page: 1,
      limit: PAGE_LIMIT,
      sort: 'name_asc',
      search: debounced || undefined,
    })
      .then((result) => {
        if (!active) return;
        setProducts(result.items.filter((product) => product.isActive));
        setTotal(result.meta.total);
      })
      .catch((err) => {
        if (!active) return;
        setProducts(null);
        setError(errorMessage(err, 'No pudimos cargar los productos. Inténtalo otra vez.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced, refreshToken, reloadKey]);

  return (
    <section className="flex flex-col gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="pos-search" className="sr-only">
            Buscar productos para vender
          </label>
          <Icon
            name="search"
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/45"
          />
          <input
            id="pos-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre, SKU o color…"
            className="h-11 w-full rounded-full border border-tinta/20 bg-[#fffdf8] pr-4 pl-10 text-sm text-tinta placeholder:text-tinta/45 focus:border-cobalto focus:ring-2 focus:ring-cobalto/20 focus:outline-none"
            autoComplete="off"
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          loading={loading}
          aria-label="Recargar productos"
          className="size-11 shrink-0 px-0"
        >
          <Icon name="refresh" size={16} />
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-tinta/55">
        <h2 className="font-display text-base font-bold text-tinta">Productos</h2>
        {products ? (
          <span aria-live="polite">
            {total > products.length
              ? `Mostrando ${products.length} de ${total} · afina tu búsqueda`
              : `${products.length} ${products.length === 1 ? 'producto' : 'productos'}`}
          </span>
        ) : null}
      </div>

      {loading && !products ? (
        <LoadingBlock label="Cargando catálogo…" />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{error}</p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Reintentar
          </Button>
        </div>
      ) : products && products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-tinta/15 px-4 py-8 text-center text-sm text-tinta/60">
          {debounced
            ? `No encontramos productos activos para "${debounced}".`
            : 'No hay productos activos en el catálogo.'}
        </div>
      ) : products ? (
        <ul
          className={`grid gap-3 transition-opacity sm:grid-cols-2 ${loading ? 'opacity-60' : ''}`}
        >
          {products.map((product) => {
            const priceCents = toCents(product.price);
            const activeVariants = product.variants.filter((variant) => variant.isActive);
            return (
              <li
                key={product.id}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border border-tinta/10 bg-hueso/40 p-3"
              >
                <div className="flex items-start gap-3">
                  <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-hueso-dark">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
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
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug font-bold text-tinta">{product.name}</p>
                    <p className="mt-0.5 text-[11px] text-tinta/55">
                      {product.category.name} · {product.sku}
                    </p>
                  </div>
                  <p className="shrink-0 font-display text-sm font-extrabold whitespace-nowrap text-tinta">
                    {formatCents(priceCents, 'PEN')}
                  </p>
                </div>

                {activeVariants.length === 0 ? (
                  <p className="text-xs text-tinta/50 italic">Sin variantes activas.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeVariants.map((variant) => {
                      const available = posAvailable(variant.stock - (variant.reservedStock ?? 0));
                      const inTicket = ticketQuantities[variant.id] ?? 0;
                      const soldOut = available <= 0;
                      const maxed = !soldOut && inTicket >= available;
                      const blocked = disabled || soldOut || maxed;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={blocked}
                          onClick={() =>
                            onAdd({
                              variantId: variant.id,
                              productId: product.id,
                              productName: product.name,
                              sku: variant.sku,
                              color: variant.color,
                              size: variant.size,
                              unitPriceCents: priceCents,
                              stock: available,
                            })
                          }
                          title={
                            soldOut
                              ? 'Variante agotada'
                              : maxed
                                ? 'Ya agregaste todo el stock disponible'
                                : `Agregar ${variant.color} · ${variant.size} al ticket`
                          }
                          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            inTicket > 0
                              ? 'border-cobalto bg-cobalto/10 text-cobalto-dark'
                              : 'border-tinta/15 bg-[#fffdf8] text-tinta hover:border-cobalto hover:text-cobalto'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="size-3 shrink-0 rounded-full border border-tinta/20"
                            style={{ backgroundColor: variant.colorHex ?? '#EDE6DA' }}
                          />
                          {variant.color} · {variant.size}
                          <span className="font-normal text-tinta/50">
                            {soldOut ? 'agotado' : `${available} u.`}
                          </span>
                          {inTicket > 0 ? (
                            <span className="rounded-full bg-cobalto px-1.5 text-[10px] font-bold text-hueso">
                              {inTicket}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
