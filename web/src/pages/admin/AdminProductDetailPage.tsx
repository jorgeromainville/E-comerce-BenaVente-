import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { EmptyState } from '../../components/admin/EmptyState';
import { ProductFormDialog } from '../../components/admin/ProductFormDialog';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from '../../components/admin/TableShell';
import { VariantFormDialog } from '../../components/admin/VariantFormDialog';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import {
  deactivateProduct,
  deactivateProductVariant,
  errorMessage,
  getAdminProduct,
  getAllCategories,
  isApiError,
  updateProduct,
  updateProductVariant,
} from '../../lib/api';
import type { Category, Product, ProductVariant } from '../../lib/types';
import { formatCents, toCents } from '../../logic/money.ts';

export function AdminProductDetailPage() {
  const { productId = '' } = useParams<{ productId: string }>();
  const { settings } = useSettings();
  const toast = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [confirmProductOff, setConfirmProductOff] = useState(false);
  const [variantToDeactivate, setVariantToDeactivate] = useState<ProductVariant | null>(null);
  const [busy, setBusy] = useState(false);

  useSeo({
    title: product ? `Panel · ${product.name}` : 'Panel · Producto',
    description: 'Detalle, variantes y stock de un producto de BenaVente.',
    path: `/admin/productos/${productId}`,
    noindex: true,
  });

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await getAllCategories());
    } catch {
      // Las categorías se recargan al abrir el formulario de edición.
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getAdminProduct(productId)
      .then((result) => {
        if (active) setProduct(result);
      })
      .catch((err) => {
        if (!active) return;
        setProduct(null);
        if (isApiError(err) && err.statusCode === 404) {
          setError('No encontramos este producto. Puede que el enlace sea incorrecto.');
        } else {
          setError(errorMessage(err, 'No pudimos cargar el producto. Inténtalo otra vez.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, reloadKey]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function handleToggleProductActive(nextActive: boolean) {
    if (!product) return;
    setBusy(true);
    try {
      const updated = await updateProduct(product.id, { isActive: nextActive });
      setProduct(updated);
      setConfirmProductOff(false);
      toast.success(
        nextActive ? 'El producto volvió a estar visible en la tienda.' : 'Desactivamos el producto.',
      );
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos actualizar el producto. Inténtalo otra vez.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivateProduct() {
    if (!product) return;
    setBusy(true);
    try {
      await deactivateProduct(product.id);
      setProduct((current) => (current ? { ...current, isActive: false } : current));
      setConfirmProductOff(false);
      toast.success('El producto quedó inactivo y ya no se muestra en la tienda.');
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos desactivar el producto. Inténtalo otra vez.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivateVariant() {
    if (!product || !variantToDeactivate) return;
    setBusy(true);
    try {
      const updated = await deactivateProductVariant(product.id, variantToDeactivate.id);
      setProduct(updated);
      setVariantToDeactivate(null);
      toast.success('La variante quedó inactiva.');
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos desactivar la variante. Inténtalo otra vez.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleReactivateVariant(variant: ProductVariant) {
    if (!product) return;
    setBusy(true);
    try {
      const updated = await updateProductVariant(product.id, variant.id, { isActive: true });
      setProduct(updated);
      toast.success('La variante volvió a estar disponible.');
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos reactivar la variante. Inténtalo otra vez.'));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !product) {
    return (
      <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8]">
        <LoadingBlock label="Cargando producto…" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-14 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Icon name="alert" size={24} />
        </span>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-tinta">
          No pudimos mostrar el producto
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-tinta/70">{error}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
          <Link to="/admin/productos" className={buttonStyles({ variant: 'ghost' })}>
            <Icon name="arrowLeft" size={16} />
            Volver a productos
          </Link>
        </div>
      </div>
    );
  }

  const compareCents = product.compareAtPrice != null ? toCents(product.compareAtPrice) : 0;
  const priceCents = toCents(product.price);
  const hasOffer = compareCents > priceCents;

  const facts: Array<{ label: string; value: string }> = [
    { label: 'Categoría', value: product.category.name },
    { label: 'IGV', value: `${Number(product.taxRate)}%` },
    { label: 'Unidad', value: product.unit },
    { label: 'Stock mínimo', value: `${product.minStock} u.` },
    {
      label: 'Costo',
      value: product.cost != null ? formatCents(toCents(product.cost), 'PEN') : 'Sin registrar',
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/productos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta/70 underline-offset-4 transition-colors hover:text-cobalto hover:underline"
        >
          <Icon name="arrowLeft" size={16} />
          Volver a productos
        </Link>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          loading={loading}
        >
          <Icon name="refresh" size={15} />
          Actualizar
        </Button>
      </div>

      <AdminPageHeader
        eyebrow="Detalle de producto"
        title={product.name}
        description={`SKU ${product.sku}${product.featured ? ' · Destacado en portada' : ''}`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
              <Icon name="edit" size={15} />
              Editar producto
            </Button>
            {product.isActive ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-700 hover:bg-red-50"
                onClick={() => setConfirmProductOff(true)}
              >
                Desactivar
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleToggleProductActive(true)}
                loading={busy}
              >
                Reactivar producto
              </Button>
            )}
          </>
        }
      />

      {!product.isActive ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
          Este producto está inactivo: no aparece en la tienda pública ni se puede comprar.
        </div>
      ) : null}

      <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="aspect-square w-full max-w-36 overflow-hidden rounded-2xl bg-hueso-dark">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="size-full object-cover"
              />
            ) : (
              <span className="flex size-full items-center justify-center text-tinta/35">
                <Icon name="bag" size={28} />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end gap-3">
              <p className="font-display text-3xl font-extrabold tracking-tight text-tinta">
                {formatCents(priceCents, 'PEN')}
              </p>
              {hasOffer ? (
                <p className="pb-1 text-sm text-tinta/50 line-through">
                  {formatCents(compareCents, 'PEN')}
                </p>
              ) : null}
              {product.isActive ? (
                <Badge tone="success" className="mb-1.5">
                  Activo
                </Badge>
              ) : (
                <Badge tone="neutral" className="mb-1.5">
                  Inactivo
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-tinta/55">
              Precio de venta en soles · {product.stock} unidades en stock
              {product.reservedStock > 0 ? ` (${product.reservedStock} reservadas)` : ''}
            </p>

            {product.description ? (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-tinta/75">
                {product.description}
              </p>
            ) : (
              <p className="mt-4 text-sm text-tinta/45 italic">Sin descripción registrada.</p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-tinta/10 pt-4 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-[11px] font-bold tracking-[0.12em] text-tinta/50 uppercase">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 truncate font-semibold text-tinta">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
              Variantes ({product.variants.length})
            </h2>
            <p className="text-sm text-tinta/60">
              Tallas y colores con su stock real. El stock solo cambia con ventas, devoluciones o
              ajustes de inventario.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingVariant(null);
              setVariantDialogOpen(true);
            }}
          >
            <Icon name="plus" size={16} />
            Agregar variante
          </Button>
        </div>

        {product.variants.length === 0 ? (
          <EmptyState icon="box" title="Este producto no tiene variantes" />
        ) : (
          <TableShell label="Variantes del producto" minWidth="min-w-[820px]">
            <thead>
              <tr>
                <th className={TH_CLASS}>Variante</th>
                <th className={TH_CLASS}>SKU</th>
                <th className={TH_CLASS}>Stock</th>
                <th className={TH_CLASS}>Mínimo</th>
                <th className={TH_CLASS}>Estado</th>
                <th className={TH_CLASS}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant) => {
                const low = variant.stock <= variant.minStock;
                return (
                  <tr key={variant.id} className={TR_CLASS}>
                    <td className={TD_CLASS}>
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="size-4 shrink-0 rounded-full border border-tinta/15"
                          style={{ backgroundColor: variant.colorHex ?? '#EDE6DA' }}
                        />
                        <span className="font-semibold text-tinta">{variant.color}</span>
                        <span className="rounded-full bg-hueso-dark px-2 py-0.5 text-xs font-semibold text-tinta/75">
                          {variant.size}
                        </span>
                      </div>
                    </td>
                    <td className={`${TD_CLASS} text-xs text-tinta/70`}>{variant.sku}</td>
                    <td className={TD_CLASS}>
                      <Badge tone={variant.stock === 0 ? 'danger' : low ? 'warning' : 'success'}>
                        {variant.stock} u.
                      </Badge>
                      {variant.reservedStock > 0 ? (
                        <p className="mt-1 text-[11px] text-tinta/55">
                          {variant.reservedStock} reservadas
                        </p>
                      ) : null}
                    </td>
                    <td className={`${TD_CLASS} tabular-nums text-tinta/80`}>{variant.minStock}</td>
                    <td className={TD_CLASS}>
                      {variant.isActive ? (
                        <Badge tone="info">Activa</Badge>
                      ) : (
                        <Badge tone="neutral">Inactiva</Badge>
                      )}
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <Link
                          to={`/admin/inventario?producto=${product.id}&variante=${variant.id}&ajustar=1`}
                          className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                        >
                          Ajustar stock
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingVariant(variant);
                            setVariantDialogOpen(true);
                          }}
                        >
                          <Icon name="edit" size={14} />
                          Editar
                        </Button>
                        {variant.isActive ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-700 hover:bg-red-50"
                            onClick={() => setVariantToDeactivate(variant)}
                          >
                            Desactivar
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleReactivateVariant(variant)}
                            disabled={busy}
                          >
                            Reactivar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        )}
      </section>

      <ProductFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        product={product}
        categories={categories}
        defaultTaxRate={settings.taxRate}
        defaultMinStock={settings.lowStockThreshold}
        onSaved={(saved) => setProduct(saved)}
      />

      <VariantFormDialog
        open={variantDialogOpen}
        onClose={() => setVariantDialogOpen(false)}
        productId={product.id}
        variant={editingVariant}
        defaultMinStock={settings.lowStockThreshold}
        onSaved={(saved) => setProduct(saved)}
      />

      <ConfirmDialog
        open={confirmProductOff}
        onClose={() => {
          if (!busy) setConfirmProductOff(false);
        }}
        onConfirm={() => void handleDeactivateProduct()}
        title="Desactivar producto"
        description={`"${product.name}" dejará de mostrarse en la tienda. Podrás reactivarlo cuando quieras.`}
        confirmLabel="Desactivar"
        tone="danger"
        loading={busy}
      />

      <ConfirmDialog
        open={variantToDeactivate !== null}
        onClose={() => {
          if (!busy) setVariantToDeactivate(null);
        }}
        onConfirm={() => void handleDeactivateVariant()}
        title="Desactivar variante"
        description={
          variantToDeactivate
            ? `${variantToDeactivate.color} · ${variantToDeactivate.size} dejará de ofrecerse en la tienda. El stock se conserva.`
            : undefined
        }
        confirmLabel="Desactivar"
        tone="danger"
        loading={busy}
      />
    </div>
  );
}
