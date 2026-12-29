import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { availableStock } from '../../logic/variants.ts';
import { toCents } from '../../logic/money.ts';
import type { CartItem } from '../../lib/types';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';
import { QuantityStepper } from '../ui/QuantityStepper';
import { Spinner } from '../ui/Spinner';

interface CartLineItemProps {
  item: CartItem;
  onNavigate?: () => void;
  compact?: boolean;
}

export function CartLineItem({ item, onNavigate, compact = false }: CartLineItemProps) {
  const { updateItem, removeItem, mutatingVariantId } = useCart();
  const toast = useToast();
  const { product } = item.variant;
  const available = availableStock(item.variant);
  const busy = mutatingVariantId === item.variantId;
  const unitCents = toCents(product.price);
  const maxQuantity = Math.max(1, Math.min(available, 999));

  async function handleRemove() {
    const ok = await removeItem(item.variantId);
    if (ok) toast.info(`Quitamos ${product.name} de tu carrito.`);
  }

  return (
    <article
      className={`relative flex gap-3.5 rounded-2xl border border-tinta/10 bg-[#fffdf8] p-3 sm:gap-4 ${
        busy ? 'opacity-70' : ''
      }`}
      aria-busy={busy || undefined}
    >
      <Link
        to={`/producto/${product.slug}`}
        onClick={onNavigate}
        className="block shrink-0 overflow-hidden rounded-xl bg-hueso-dark"
        aria-label={`Ver ${product.name}`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className={`${compact ? 'size-20 sm:size-24' : 'size-24 sm:size-28'} object-cover`}
          />
        ) : (
          <span className={`${compact ? 'size-20 sm:size-24' : 'size-24 sm:size-28'} flex items-center justify-center text-tinta/40`}>
            <Icon name="bag" size={26} />
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-tinta/55 uppercase">
              {product.category.name}
            </p>
            <Link
              to={`/producto/${product.slug}`}
              onClick={onNavigate}
              className="mt-0.5 block font-display text-base leading-snug font-bold text-tinta hover:text-cobalto"
            >
              {product.name}
            </Link>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-tinta/65">
              <span className="inline-flex items-center gap-1.5">
                {item.variant.colorHex ? (
                  <span
                    className="size-3 rounded-full border border-tinta/15"
                    style={{ backgroundColor: item.variant.colorHex }}
                    aria-hidden="true"
                  />
                ) : null}
                {item.variant.color}
              </span>
              <span aria-hidden="true">·</span>
              <span>Talla {item.variant.size}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={busy}
            className="-mt-1 -mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-tinta/55 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
            aria-label={`Quitar ${product.name} del carrito`}
          >
            {busy ? <Spinner className="size-3.5" /> : <Icon name="trash" size={16} />}
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          <div className="flex flex-col gap-1">
            <QuantityStepper
              value={item.quantity}
              onChange={(next) => void updateItem(item.variantId, next)}
              min={1}
              max={maxQuantity}
              disabled={busy || available <= 0}
              size="sm"
              label={`Cantidad de ${product.name}`}
            />
            {available <= 0 ? (
              <p className="text-[11px] font-medium text-red-700">Agotado por ahora</p>
            ) : item.quantity > available ? (
              <p className="text-[11px] font-medium text-amber-800">
                Solo {available === 1 ? 'queda 1 unidad' : `quedan ${available} unidades`}.
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <Money
              amountCents={unitCents * item.quantity}
              showSecondary={false}
              className="font-display text-base font-bold text-tinta"
            />
            <p className="text-[11px] text-tinta/55">
              {item.quantity} × <Money amountCents={unitCents} showSecondary={false} />
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
