import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { computeCartSummary } from '../../logic/cart.ts';
import { toCents } from '../../logic/money.ts';
import { CartLineItem } from '../cart/CartLineItem';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { LoadingBlock } from '../ui/Spinner';
import { Money } from '../ui/Money';
import { SidePanel } from '../ui/SidePanel';

export function CartDrawer() {
  const { isOpen, closeCart, items, itemCount, loading, error, refresh } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const summary = computeCartSummary(
    items.map((item) => ({
      quantity: item.quantity,
      unitPricePenCents: toCents(item.variant.product.price),
    })),
    'DELIVERY',
    {
      shippingCostPenCents: toCents(settings.shippingCost),
      freeShippingThresholdPenCents: toCents(settings.freeShippingThreshold),
      taxRatePercent: settings.taxRate,
    },
  );

  function goTo(path: string) {
    closeCart();
    navigate(path);
  }

  return (
    <SidePanel
      open={isOpen}
      onClose={closeCart}
      title={`Tu carrito${itemCount > 0 ? ` (${itemCount})` : ''}`}
      widthClass="max-w-lg"
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-lg font-bold text-tinta">Total</p>
                <p className="text-xs text-tinta/60">IGV incluido · envío calculado al pagar</p>
              </div>
              <Money
                amountCents={summary.totalPenCents}
                inline={false}
                className="text-right font-display text-xl leading-tight font-extrabold text-tinta"
                secondaryClassName="text-xs font-medium text-tinta/60"
              />
            </div>
            <Button fullWidth size="lg" onClick={() => goTo('/checkout')}>
              Ir a pagar
              <Icon name="arrowRight" size={18} />
            </Button>
            <Button fullWidth variant="secondary" onClick={() => goTo('/carrito')}>
              Ver carrito completo
            </Button>
          </div>
        ) : null
      }
    >
      {loading && items.length === 0 ? (
        <LoadingBlock label="Cargando tu carrito…" />
      ) : error && items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
            <Icon name="alert" size={24} />
          </span>
          <p className="max-w-xs text-sm leading-relaxed text-tinta/75">{error}</p>
          <Button variant="secondary" onClick={() => void refresh()}>
            Reintentar
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-14 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-hueso-dark text-tinta/70">
            <Icon name="bag" size={28} />
          </span>
          <div>
            <p className="font-display text-xl font-bold text-tinta">Tu carrito está vacío.</p>
            <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-tinta/65">
              Empieza por lo que más te gusta.
            </p>
          </div>
          <Button onClick={() => goTo('/tienda')}>
            Ver la tienda
            <Icon name="arrowRight" size={17} />
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </p>
          ) : null}
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.variantId}>
                <CartLineItem item={item} onNavigate={closeCart} compact />
              </li>
            ))}
          </ul>
          <p className="pt-1 text-center text-xs text-tinta/60">
            ¿Quieres ver el detalle?{' '}
            <Link
              to="/carrito"
              onClick={closeCart}
              className="font-semibold text-cobalto underline-offset-2 hover:underline"
            >
              Abrir carrito
            </Link>
          </p>
        </div>
      )}
    </SidePanel>
  );
}
