import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CatalogFilterPanel } from '../components/catalog/CatalogFilterPanel';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import { Icon } from '../components/ui/Icon';
import { ProductGridSkeleton } from '../components/ui/Skeleton';
import { SidePanel } from '../components/ui/SidePanel';
import { useSeo } from '../hooks/useSeo';
import { errorMessage, getCategories, getProducts } from '../lib/api';
import type { Category, Paginated, Product } from '../lib/types';
import {
  CATALOG_SORT_OPTIONS,
  buildCatalogApiQuery,
  buildCatalogSearchParams,
  buildPageList,
  countActiveCatalogFilters,
  formatPriceFilterSummary,
  hasActiveCatalogFilters,
  parseCatalogFilters,
  type CatalogFilters,
  type ProductSort,
} from '../logic/catalog.ts';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseCatalogFilters(searchParams), [searchParams]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Paginated<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.search);
  const resultsRef = useRef<HTMLDivElement>(null);

  useSeo({
    title: 'Tienda',
    description:
      'Explora la tienda BenaVente: polos de algodón pima, casacas, pantalones y accesorios. Precios en soles con equivalencia en dólares y envíos a todo el Perú.',
    path: '/tienda',
  });

  useEffect(() => {
    let active = true;
    getCategories()
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch(() => {
        // El filtro de categorías queda vacío; el catálogo sigue funcionando.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getProducts(buildCatalogApiQuery(filters))
      .then((result) => {
        if (!active) return;
        setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          errorMessage(
            err,
            'No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez.',
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, reloadKey]);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  // Si la página pedida quedó fuera de rango, corrige a la última disponible.
  useEffect(() => {
    if (!data) return;
    if (filters.page > 1 && data.meta.totalPages >= 1 && filters.page > data.meta.totalPages) {
      patchFilters({ page: data.meta.totalPages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, filters.page]);

  function patchFilters(patch: Partial<CatalogFilters>) {
    const next: CatalogFilters = { ...filters, ...patch };
    if (patch.page === undefined) next.page = 1;
    setSearchParams(buildCatalogSearchParams(next), { replace: true });
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    patchFilters({ search: searchInput.trim().slice(0, 160) });
  }

  function goToPage(page: number) {
    patchFilters({ page });
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const activeCount = countActiveCatalogFilters(filters);
  const hasFilters = hasActiveCatalogFilters(filters);
  const selectedCategory = categories.find((category) => category.slug === filters.category);
  const priceSummary = formatPriceFilterSummary(filters.minPrice, filters.maxPrice);
  const meta = data?.meta;
  const items = data?.items ?? [];
  const rangeStart = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const rangeEnd = meta ? Math.min(meta.total, meta.page * meta.limit) : 0;

  const filterPanel = (idPrefix: string) => (
    <CatalogFilterPanel
      filters={filters}
      categories={categories}
      onPatch={patchFilters}
      onClear={clearFilters}
      idPrefix={idPrefix}
    />
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <header className="max-w-2xl">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Catálogo</p>
        <h1 className="mt-2 font-display text-4xl leading-[0.98] font-extrabold tracking-[-0.035em] text-tinta sm:text-5xl lg:text-6xl">
          Tienda
        </h1>
        <p className="mt-4 text-base leading-relaxed text-tinta/70 sm:text-lg">
          Todo para vestirte sin pensarlo dos veces.
        </p>
      </header>

      <div className="mt-9 grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-10 xl:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filtros del catálogo">
          <div className="sticky top-28 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5">
            {filterPanel('desktop-filter')}
          </div>
        </aside>

        <div ref={resultsRef} className="min-w-0 scroll-mt-28">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form onSubmit={handleSearchSubmit} role="search" className="relative w-full sm:max-w-sm">
                <label htmlFor="catalog-search" className="sr-only">
                  Buscar productos
                </label>
                <Icon
                  name="search"
                  size={17}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/50"
                />
                <input
                  id="catalog-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Busca polos, casacas, pantalones…"
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-tinta/15 bg-[#fffdf8] pr-4 pl-10 text-sm text-tinta placeholder:text-tinta/45 focus:border-cobalto focus:outline-none focus:ring-2 focus:ring-cobalto/20"
                />
              </form>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="md"
                  className="shrink-0 lg:hidden"
                  onClick={() => setFiltersOpen(true)}
                >
                  <Icon name="sliders" size={17} />
                  Filtros
                  {activeCount > 0 ? (
                    <span className="ml-0.5 inline-flex size-5 items-center justify-center rounded-full bg-cobalto text-[11px] font-bold text-hueso">
                      {activeCount}
                    </span>
                  ) : null}
                </Button>

                <label htmlFor="catalog-sort" className="sr-only">
                  Ordenar por
                </label>
                <Select
                  id="catalog-sort"
                  value={filters.sort}
                  onChange={(event) => patchFilters({ sort: event.target.value as ProductSort })}
                  className="min-w-0 flex-1 rounded-full py-2.5 lg:w-56 lg:flex-none"
                >
                  {CATALOG_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-tinta/65" aria-live="polite">
                {loading && !data
                  ? 'Cargando prendas…'
                  : meta
                    ? meta.total === 0
                      ? 'Sin resultados'
                      : `Mostrando ${rangeStart}–${rangeEnd} de ${meta.total} ${meta.total === 1 ? 'prenda' : 'prendas'}`
                    : ''}
              </p>
            </div>

            {hasFilters ? (
              <div className="flex flex-wrap items-center gap-2" aria-label="Filtros activos">
                {filters.search ? (
                  <FilterChip
                    label={`Búsqueda: “${filters.search}”`}
                    onRemove={() => {
                      setSearchInput('');
                      patchFilters({ search: '' });
                    }}
                  />
                ) : null}
                {filters.category ? (
                  <FilterChip
                    label={selectedCategory?.name ?? filters.category}
                    onRemove={() => patchFilters({ category: '' })}
                  />
                ) : null}
                {filters.size ? (
                  <FilterChip
                    label={`Talla ${filters.size}`}
                    onRemove={() => patchFilters({ size: '' })}
                  />
                ) : null}
                {priceSummary ? (
                  <FilterChip
                    label={priceSummary}
                    onRemove={() => patchFilters({ minPrice: '', maxPrice: '' })}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-cobalto underline-offset-2 hover:underline"
                >
                  Limpiar todo
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-7">
            {error && !data ? (
              <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-14 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <Icon name="alert" size={24} />
                </span>
                <p className="max-w-md text-sm leading-relaxed text-tinta/75">{error}</p>
                <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
                  <Icon name="refresh" size={16} />
                  Reintentar
                </Button>
              </div>
            ) : !data && loading ? (
              <ProductGridSkeleton count={9} />
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-14 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
                  <Icon name="search" size={24} />
                </span>
                <div>
                  <p className="font-display text-xl font-bold text-tinta">
                    No encontramos prendas con esos filtros.
                  </p>
                  <p className="mt-1.5 text-sm text-tinta/65">Prueba limpiar la búsqueda.</p>
                </div>
                {hasFilters ? (
                  <Button onClick={clearFilters}>Limpiar filtros</Button>
                ) : (
                  <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
                    Recargar catálogo
                  </Button>
                )}
              </div>
            ) : (
              <>
                {error ? (
                  <p
                    role="alert"
                    className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
                  >
                    {error}
                  </p>
                ) : null}
                <div
                  className={`grid grid-cols-2 gap-x-4 gap-y-9 transition-opacity sm:gap-x-6 lg:grid-cols-3 ${
                    loading ? 'opacity-55' : 'opacity-100'
                  }`}
                  aria-busy={loading || undefined}
                >
                  {items.map((product, index) => (
                    <ProductCard key={product.id} product={product} priority={index < 3} />
                  ))}
                </div>

                {meta && meta.totalPages > 1 ? (
                  <nav aria-label="Paginación" className="mt-12 flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => goToPage(meta.page - 1)}
                      disabled={meta.page <= 1}
                      className="inline-flex size-10 items-center justify-center rounded-full border border-tinta/15 text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso disabled:pointer-events-none disabled:opacity-35"
                      aria-label="Página anterior"
                    >
                      <Icon name="arrowLeft" size={17} />
                    </button>

                    {buildPageList(meta.page, meta.totalPages).map((token, index) =>
                      token === 'ellipsis' ? (
                        <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-tinta/45" aria-hidden="true">
                          …
                        </span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => goToPage(token)}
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
                      onClick={() => goToPage(meta.page + 1)}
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
        </div>
      </div>

      <SidePanel
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros"
        widthClass="max-w-sm"
        footer={
          <Button fullWidth size="lg" onClick={() => setFiltersOpen(false)}>
            Ver resultados
          </Button>
        }
      >
        {filterPanel('mobile-filter')}
      </SidePanel>
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-tinta/15 bg-[#fffdf8] py-1 pr-1 pl-3 text-xs font-semibold text-tinta">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="inline-flex size-6 items-center justify-center rounded-full text-tinta/60 transition-colors hover:bg-tinta/8 hover:text-tinta"
        aria-label={`Quitar filtro ${label}`}
      >
        <Icon name="close" size={13} />
      </button>
    </span>
  );
}
