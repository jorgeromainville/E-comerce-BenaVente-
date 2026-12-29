import { Link } from 'react-router-dom';
import { discountPercent } from '../../logic/cart.ts';
import { toCents } from '../../logic/money.ts';
import { totalAvailableStock, uniqueColors } from '../../logic/variants.ts';
import type { Product } from '../../lib/types';
import { Money } from '../ui/Money';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const activeVariants = (product.variants ?? []).filter((variant) => variant.isActive !== false);
  const totalStock =
    activeVariants.length > 0
      ? totalAvailableStock(activeVariants)
      : Math.max((product.stock ?? 0) - (product.reservedStock ?? 0), 0);
  const soldOut = totalStock <= 0;
  const priceCents = toCents(product.price);
  const compareCents = product.compareAtPrice ? toCents(product.compareAtPrice) : 0;
  const hasDiscount = compareCents > priceCents;
  const discount = discountPercent(product.price, product.compareAtPrice);
  const colors = uniqueColors(activeVariants).slice(0, 4);

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={`/producto/${product.slug}`}
        className="flex h-full flex-col rounded-[1.5rem] outline-none"
        aria-label={`Ver ${product.name}`}
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-hueso-dark">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={`${product.name} — BenaVente`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045] ${
                soldOut ? 'opacity-70 saturate-[0.75]' : ''
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-tinta/35">
              <span className="font-display text-4xl font-extrabold">B</span>
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {hasDiscount && discount > 0 ? (
              <span className="rounded-full bg-cobalto px-2.5 py-1 text-[11px] font-bold text-hueso shadow-sm">
                -{discount} %
              </span>
            ) : null}
            {product.featured && !soldOut ? (
              <span className="rounded-full bg-hueso/92 px-2.5 py-1 text-[11px] font-bold text-tinta shadow-sm backdrop-blur-sm">
                Favorito
              </span>
            ) : null}
          </div>

          {soldOut ? (
            <span className="absolute top-3 right-3 rounded-full bg-tinta/90 px-2.5 py-1 text-[11px] font-bold text-hueso">
              Agotado
            </span>
          ) : null}

          <span className="absolute right-3 bottom-3 inline-flex size-9 translate-y-1 items-center justify-center rounded-full bg-hueso text-tinta opacity-0 shadow-md transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </span>
        </div>

        <div className="flex flex-1 flex-col px-1 pt-3.5">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-tinta/55 uppercase">
            {product.category.name}
          </p>
          <h3 className="mt-1 font-display text-lg leading-snug font-bold tracking-tight text-tinta transition-colors group-hover:text-cobalto">
            {product.name}
          </h3>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Money
              amountCents={priceCents}
              className="font-display text-base font-extrabold text-tinta"
              secondaryClassName="text-xs font-medium text-tinta/55"
            />
            {hasDiscount ? (
              <span className="text-xs text-tinta/45 line-through">
                <Money amountCents={compareCents} showSecondary={false} />
              </span>
            ) : null}
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            {colors.map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="size-3 rounded-full border border-tinta/15"
                style={{ backgroundColor: color.hex ?? '#d8c7b2' }}
              />
            ))}
            {colors.length > 0 ? (
              <span className="ml-1 text-[11px] text-tinta/50">
                {colors.length === 1 ? '1 color' : `${colors.length} colores`}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
