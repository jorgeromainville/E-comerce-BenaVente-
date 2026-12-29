import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/product/ProductCard';
import { VariantPicker } from '../components/product/VariantPicker';
import { Button, buttonStyles } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Money } from '../components/ui/Money';
import { QuantityStepper } from '../components/ui/QuantityStepper';
import { Skeleton } from '../components/ui/Skeleton';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useSeo } from '../hooks/useSeo';
import { errorMessage, getProduct, isApiError } from '../lib/api';
import { DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, absoluteUrl } from '../lib/site';
import type { ProductDetail } from '../lib/types';
import { discountPercent } from '../logic/cart.ts';
import { formatCents, toCents } from '../logic/money.ts';
import {
  availableStock,
  findVariant,
  firstAvailableSize,
  getInitialSelection,
  isSizeAvailable,
  selectColor,
  stockState,
  totalAvailableStock,
  uniqueColors,
  uniqueSizes,
  type VariantSelection,
} from '../logic/variants.ts';

interface LoadError {
  message: string;
  notFound: boolean;
}

function activeVariantsOf(product: ProductDetail | null) {
  return (product?.variants ?? []).filter((variant) => variant.isActive !== false);
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem, openCart } = useCart();
  const { settings } = useSettings();
  const toast = useToast();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selection, setSelection] = useState<VariantSelection | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setProduct(null);
    setSelection(null);
    setQuantity(1);
    setAddError(null);

    getProduct(slug ?? '')
      .then((detail) => {
        if (!active) return;
        setProduct(detail);
        setSelection(getInitialSelection(activeVariantsOf(detail)));
      })
      .catch((err) => {
        if (!active) return;
        if (isApiError(err) && err.statusCode === 404) {
          setError({
            message: 'No encontramos esta prenda. Puede que ya no esté disponible.',
            notFound: true,
          });
        } else {
          setError({
            message: errorMessage(
              err,
              'No pudimos cargar la prenda. Revisa tu conexión e inténtalo otra vez.',
            ),
            notFound: false,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  const activeVariants = useMemo(() => activeVariantsOf(product), [product]);
  const totalStock = totalAvailableStock(activeVariants);
  const selectedVariant = selection
    ? findVariant(activeVariants, selection.color, selection.size)
    : undefined;
  const available = availableStock(selectedVariant);
  const lowThreshold = settings.lowStockThreshold > 0 ? settings.lowStockThreshold : 3;
  const stock = stockState(available, lowThreshold);

  const jsonLd = useMemo(() => {
    if (!product) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description ?? DEFAULT_DESCRIPTION,
      image: [absoluteUrl(product.imageUrl || DEFAULT_OG_IMAGE)],
      sku: product.sku,
      category: product.category.name,
      brand: { '@type': 'Brand', name: 'BenaVente' },
      offers: {
        '@type': 'Offer',
        url: absoluteUrl(`/producto/${product.slug}`),
        priceCurrency: 'PEN',
        price: Number(product.price).toFixed(2),
        availability:
          totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    };
  }, [product, totalStock]);

  useSeo({
    title: product ? product.name : 'Prenda',
    description: product?.description ?? DEFAULT_DESCRIPTION,
    path: product ? `/producto/${product.slug}` : undefined,
    image: product?.imageUrl || DEFAULT_OG_IMAGE,
    type: 'product',
    jsonLd,
  });

  async function refreshProductAfterConflict() {
    if (!slug) return;
    try {
      const detail = await getProduct(slug);
      setProduct(detail);
      const variants = activeVariantsOf(detail);
      setSelection((current) => {
        if (!current) return getInitialSelection(variants);
        if (isSizeAvailable(variants, current.color, current.size)) return current;
        const fallback = firstAvailableSize(variants, current.color);
        if (fallback) return { color: current.color, size: fallback };
        return selectColor(variants, current, current.color) ?? getInitialSelection(variants);
      });
      setQuantity(1);
    } catch {
      // Si falla la recarga, se mantiene la información actual.
    }
  }

  function handleColorChange(color: string) {
    setSelection(selectColor(activeVariants, selection, color));
    setQuantity(1);
    setAddError(null);
  }

  function handleSizeChange(size: string) {
    if (!selection) return;
    setSelection({ color: selection.color, size });
    setQuantity(1);
    setAddError(null);
  }

  async function handleAddToCart() {
    if (!product || !selectedVariant || available <= 0) return;
    setAdding(true);
    setAddError(null);
    try {
      const qty = Math.min(quantity, Math.max(1, Math.min(available, 99)));
      await addItem(selectedVariant.id, qty);
      toast.success(
        `${product.name} (${selectedVariant.color}, ${selectedVariant.size}) se agregó a tu carrito.`,
      );
      openCart();
    } catch (err) {
      const message = errorMessage(err, 'No pudimos agregar la prenda al carrito.');
      setAddError(message);
      toast.error(message);
      if (/stock|agotad|disponible/i.test(message)) {
        await refreshProductAfterConflict();
      }
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <Skeleton className="h-4 w-64" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14" role="status" aria-label="Cargando prenda">
          <Skeleton className="aspect-[4/5] w-full rounded-[2rem]" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="mt-4 h-24 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-20 text-center sm:px-8">
        <span className="flex size-16 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
          <Icon name={error?.notFound ? 'search' : 'alert'} size={28} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
          {error?.notFound ? 'Prenda no encontrada' : 'No pudimos cargar la prenda'}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-tinta/70 sm:text-base">
          {error?.message}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {error?.notFound ? (
            <Link to="/tienda" className={buttonStyles()}>
              Ver la tienda
              <Icon name="arrowRight" size={17} />
            </Link>
          ) : (
            <>
              <Button onClick={() => setReloadKey((key) => key + 1)}>
                <Icon name="refresh" size={16} />
                Reintentar
              </Button>
              <Link to="/tienda" className={buttonStyles({ variant: 'secondary' })}>
                Ver la tienda
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const priceCents = toCents(product.price);
  const compareCents = product.compareAtPrice ? toCents(product.compareAtPrice) : 0;
  const hasDiscount = compareCents > priceCents;
  const discount = discountPercent(product.price, product.compareAtPrice);
  const colors = uniqueColors(activeVariants);
  const sizes = uniqueSizes(activeVariants);
  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');
  const related = (product.related ?? []).filter((item) => item.isActive !== false).slice(0, 4);
  const maxQuantity = Math.max(1, Math.min(available, 99));

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-6 sm:px-8 lg:px-10 lg:py-10">
      <nav aria-label="Miga de pan" className="flex flex-wrap items-center gap-1.5 text-xs text-tinta/55 sm:text-sm">
        <Link to="/" className="transition-colors hover:text-cobalto">
          Inicio
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/tienda" className="transition-colors hover:text-cobalto">
          Tienda
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/tienda?category=${product.category.slug}`}
          className="transition-colors hover:text-cobalto"
        >
          {product.category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-tinta" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-28">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-hueso-dark shadow-[0_24px_60px_rgba(20,20,20,0.14)]">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={`${product.name} — BenaVente`}
                width={800}
                height={1000}
                decoding="async"
                {...{ fetchpriority: 'high' }}
                className={`h-full w-full object-cover ${totalStock <= 0 ? 'opacity-75 saturate-[0.75]' : ''}`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-6xl font-extrabold text-tinta/25">
                B
              </div>
            )}

            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              {hasDiscount && discount > 0 ? (
                <span className="rounded-full bg-cobalto px-3 py-1.5 text-xs font-bold text-hueso shadow-sm">
                  -{discount} %
                </span>
              ) : null}
              {product.featured ? (
                <span className="rounded-full bg-hueso/92 px-3 py-1.5 text-xs font-bold text-tinta shadow-sm backdrop-blur-sm">
                  Favorito
                </span>
              ) : null}
            </div>

            {totalStock <= 0 ? (
              <span className="absolute top-4 right-4 rounded-full bg-tinta/90 px-3 py-1.5 text-xs font-bold text-hueso">
                Agotado
              </span>
            ) : null}
          </div>

          <ul className="mt-4 grid gap-2.5 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-4 text-sm text-tinta/75 sm:grid-cols-3 sm:gap-3 sm:p-5">
            <li className="flex items-center gap-2.5">
              <Icon name="truck" size={18} className="shrink-0 text-cobalto" />
              <span>Envío gratis desde {freeShippingLabel}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Icon name="store" size={18} className="shrink-0 text-cobalto" />
              <span>Recojo en Miraflores</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Icon name="shield" size={18} className="shrink-0 text-cobalto" />
              <span>Pago seguro con MockPay (prueba)</span>
            </li>
          </ul>
        </div>

        <div>
          <Link
            to={`/tienda?category=${product.category.slug}`}
            className="text-xs font-bold tracking-[0.16em] text-cobalto uppercase hover:underline"
          >
            {product.category.name}
          </Link>
          <h1 className="mt-2 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl lg:text-5xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Money
              amountCents={priceCents}
              className="font-display text-3xl font-extrabold tracking-tight text-tinta"
              secondaryClassName="text-sm font-semibold text-tinta/55"
            />
            {hasDiscount ? (
              <>
                <span className="text-base text-tinta/45 line-through">
                  <Money amountCents={compareCents} showSecondary={false} />
                </span>
                <span className="rounded-full bg-cobalto/10 px-2.5 py-1 text-xs font-bold text-cobalto-dark">
                  Ahorras {discount} %
                </span>
              </>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs text-tinta/55">
            Precio en soles con IGV ({settings.taxRate} %) incluido.
          </p>

          {product.description ? (
            <p className="mt-5 text-base leading-relaxed text-tinta/70">{product.description}</p>
          ) : null}

          <div className="my-6 border-t border-tinta/10" />

          {activeVariants.length > 0 ? (
            <VariantPicker
              variants={activeVariants}
              selection={selection}
              onColorChange={handleColorChange}
              onSizeChange={handleSizeChange}
            />
          ) : (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Esta prenda no tiene variantes disponibles por ahora.
            </p>
          )}

          <p
            className={`mt-5 text-sm font-semibold ${
              stock === 'out'
                ? 'text-red-700'
                : stock === 'low'
                  ? 'text-amber-800'
                  : 'text-emerald-700'
            }`}
            role="status"
            aria-live="polite"
          >
            {activeVariants.length === 0
              ? ''
              : stock === 'out'
                ? 'Agotado en esta combinación'
                : stock === 'low'
                  ? `Quedan pocas unidades (${available} ${available === 1 ? 'disponible' : 'disponibles'})`
                  : `Disponible · ${available} ${available === 1 ? 'unidad' : 'unidades'}`}
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-tinta">Cantidad</span>
              <QuantityStepper
                value={Math.min(quantity, maxQuantity)}
                onChange={setQuantity}
                min={1}
                max={maxQuantity}
                disabled={available <= 0 || adding}
                label="Cantidad"
              />
            </div>
            <Button
              size="lg"
              className="flex-1"
              onClick={() => void handleAddToCart()}
              loading={adding}
              disabled={!selectedVariant || available <= 0}
            >
              {!adding ? <Icon name="bag" size={19} /> : null}
              {available <= 0 ? 'Agotado en esta combinación' : 'Agregar al carrito'}
            </Button>
          </div>

          {available <= 0 && activeVariants.length > 0 ? (
            <p className="mt-2.5 text-xs leading-relaxed text-tinta/60">
              Elige otra talla o color con stock para poder agregarlo al carrito.
            </p>
          ) : null}

          {addError ? (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {addError}
            </p>
          ) : null}

          <dl className="mt-7 grid gap-x-6 gap-y-3 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-tinta/50 uppercase">Categoría</dt>
              <dd className="mt-0.5 font-medium text-tinta">{product.category.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-tinta/50 uppercase">SKU</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-tinta">
                {selectedVariant?.sku ?? product.sku}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-tinta/50 uppercase">Colores</dt>
              <dd className="mt-0.5 font-medium text-tinta">
                {colors.map((color) => color.name).join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-tinta/50 uppercase">Tallas</dt>
              <dd className="mt-0.5 font-medium text-tinta">{sizes.join(', ')}</dd>
            </div>
          </dl>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16 border-t border-tinta/10 pt-12 lg:mt-24 lg:pt-16" aria-labelledby="related-title">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
                Misma categoría
              </p>
              <h2 id="related-title" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-tinta sm:text-3xl lg:text-4xl">
                También te puede gustar
              </h2>
            </div>
            <Link
              to={`/tienda?category=${product.category.slug}`}
              className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-tinta underline-offset-4 hover:text-cobalto hover:underline sm:inline-flex"
            >
              Ver {product.category.name}
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
