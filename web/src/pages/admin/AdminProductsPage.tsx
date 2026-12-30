import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { CategoryManagerDialog } from '../../components/admin/CategoryManagerDialog';
import { EmptyState } from '../../components/admin/EmptyState';
import { ProductFormDialog } from '../../components/admin/ProductFormDialog';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from '../../components/admin/TableShell';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Select, controlClasses } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSettings } from '../../context/SettingsContext';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getAdminProducts, getAllCategories } from '../../lib/api';
import type { Category, Paginated, Product } from '../../lib/types';
import { formatCents, toCents } from '../../logic/money.ts';

const PAGE_SIZE = 10;

export function AdminProductsPage() {
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const categoryId = searchParams.get('categoria') ?? '';
  const rawPage = Number.parseInt(searchParams.get('pagina') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchText, setSearchText] = useState(query);
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Paginated<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useSeo({
    title: 'Panel · Productos',
    description: 'Catálogo y variantes de BenaVente.',
    path: '/admin/productos',
    noindex: true,
  });

  const loadCategories = useCallback(async () => {
    try {
      const result = await getAllCategories();
      setCategories(result);
    } catch {
      // El catálogo de categorías se reintenta al abrir el gestor o recargar la página.
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    setSearchText(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getAdminProducts({
      page,
      limit: PAGE_SIZE,
      search: query || undefined,
      categoryId: categoryId || undefined,
    })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(errorMessage(err, 'No pudimos cargar los productos. Inténtalo otra vez.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, query, categoryId, reloadKey]);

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

  function clearFilters() {
    setSearchText('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  const hasFilters = Boolean(query || categoryId);
  const items = data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Productos"
        description="Administra el catálogo, los precios y las variantes con su stock mínimo."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setCategoriesOpen(true)}>
              <Icon name="tag" size={15} />
              Categorías
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
            >
              <Icon name="plus" size={16} />
              Nuevo producto
            </Button>
          </>
        }
      />

      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_15rem_auto]"
        role="search"
        aria-label="Filtrar productos"
      >
        <div className="relative">
          <label htmlFor="products-search" className="sr-only">
            Buscar productos
          </label>
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/45"
          />
          <input
            id="products-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Nombre, SKU o descripción…"
            className={`${controlClasses} pl-10`}
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor="products-category" className="sr-only">
            Categoría
          </label>
          <Select
            id="products-category"
            value={categoryId}
            onChange={(event) => patchParams({ categoria: event.target.value, pagina: '' })}
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {category.isActive ? '' : ' (inactiva)'}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" size="md" className="flex-1 xl:flex-none">
            Buscar
          </Button>
          {hasFilters ? (
            <Button variant="ghost" size="md" onClick={clearFilters}>
              Limpiar
            </Button>
          ) : null}
        </div>
      </form>

      {loading && !data ? (
        <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
          <LoadingBlock label="Cargando productos…" />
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
          icon="tag"
          title="No hay productos con estos filtros"
          description={
            hasFilters
              ? 'Prueba con otro término de búsqueda o categoría.'
              : 'Crea el primer producto para empezar a vender en la tienda.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setEditingProduct(null);
                  setFormOpen(true);
                }}
              >
                <Icon name="plus" size={16} />
                Nuevo producto
              </Button>
            )
          }
        />
      ) : (
        <div className={`flex flex-col gap-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <TableShell label="Productos del catálogo" minWidth="min-w-[880px]">
            <thead>
              <tr>
                <th className={TH_CLASS}>Producto</th>
                <th className={TH_CLASS}>Categoría</th>
                <th className={TH_CLASS}>Precio</th>
                <th className={TH_CLASS}>Stock</th>
                <th className={TH_CLASS}>Estado</th>
                <th className={TH_CLASS}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((product) => {
                const lowVariants = product.variants.filter(
                  (variant) => variant.isActive && variant.stock <= variant.minStock,
                ).length;
                return (
                  <tr key={product.id} className={TR_CLASS}>
                    <td className={TD_CLASS}>
                      <div className="flex items-center gap-3">
                        <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-hueso-dark">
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
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5 font-semibold text-tinta">
                            {product.name}
                            {product.featured ? <Badge tone="cobalto">Destacado</Badge> : null}
                          </p>
                          <p className="text-xs text-tinta/55">{product.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${TD_CLASS} text-tinta/80`}>{product.category.name}</td>
                    <td className={`${TD_CLASS} font-semibold whitespace-nowrap text-tinta`}>
                      {formatCents(toCents(product.price), 'PEN')}
                    </td>
                    <td className={TD_CLASS}>
                      <p className="font-semibold tabular-nums text-tinta">{product.stock} u.</p>
                      <p className="text-xs text-tinta/55">
                        {product.variants.length}{' '}
                        {product.variants.length === 1 ? 'variante' : 'variantes'}
                        {lowVariants > 0 ? ` · ${lowVariants} con stock bajo` : ''}
                      </p>
                    </td>
                    <td className={TD_CLASS}>
                      {product.isActive ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="neutral">Inactivo</Badge>
                      )}
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <Link
                        to={`/admin/productos/${product.id}`}
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                        aria-label={`Gestionar ${product.name}`}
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

      <ProductFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editingProduct}
        categories={categories}
        defaultTaxRate={settings.taxRate}
        defaultMinStock={settings.lowStockThreshold}
        onSaved={() => setReloadKey((key) => key + 1)}
      />

      <CategoryManagerDialog
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        categories={categories}
        onChanged={async () => {
          await loadCategories();
          setReloadKey((key) => key + 1);
        }}
      />
    </div>
  );
}
