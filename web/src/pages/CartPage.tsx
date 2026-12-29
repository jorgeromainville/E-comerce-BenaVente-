import { Link } from 'react-router-dom';
import { CartLineItem } from '../components/cart/CartLineItem';
import { CartSummary } from '../components/cart/CartSummary';
import { Button, buttonStyles } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { LoadingBlock } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSeo } from '../hooks/useSeo';

export function CartPage() {
  const { items, itemCount, loading, error, refresh } = useCart();
  const { user } = useAuth();

  useSeo({
    title: 'Tu carrito',
    description: 'Revisa las prendas de tu carrito en BenaVente antes de pagar.',
    path: '/carrito',
    noindex: true,
  });

  if (loading && items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
        <LoadingBlock label="Cargando tu carrito…" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-20 text-center sm:px-8 lg:py-28">
        <span className="flex size-20 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
          <Icon name="bag" size={34} />
        </span>
        <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
          Tu carrito está vacío.
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-tinta/70">
          Empieza por lo que más te gusta.
        </p>
        {error ? (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/tienda" className={buttonStyles({ size: 'lg' })}>
            Ver la tienda
            <Icon name="arrowRight" size={18} />
          </Link>
          {error ? (
            <Button variant="secondary" size="lg" onClick={() => void refresh()}>
              <Icon name="refresh" size={17} />
              Reintentar
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const checkoutHref = user ? '/checkout' : '/login?redirect=/checkout';

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Compra</p>
          <h1 className="mt-2 font-display text-4xl leading-none font-extrabold tracking-[-0.035em] text-tinta sm:text-5xl">
            Tu carrito
          </h1>
          <p className="mt-3 text-sm text-tinta/65">
            {itemCount} {itemCount === 1 ? 'prenda seleccionada' : 'prendas seleccionadas'}
          </p>
        </div>
        <Link
          to="/tienda"
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-tinta underline-offset-4 hover:text-cobalto hover:underline sm:self-auto"
        >
          <Icon name="arrowLeft" size={16} />
          Seguir comprando
        </Link>
      </div>

      {error ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_22rem] xl:grid-cols-[1fr_24rem]">
        <section aria-label="Prendas en tu carrito">
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.variantId}>
                <CartLineItem item={item} />
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-tinta/60">
            <Icon name="info" size={15} className="mt-0.5 shrink-0 text-tinta/45" />
            Los precios están en soles con IGV incluido. Cambia entre S/ y US$ en el encabezado
            para ver la equivalencia en dólares.
          </p>
        </section>

        <aside className="lg:sticky lg:top-28" aria-label="Resumen del pedido">
          <CartSummary
            items={items}
            deliveryType="DELIVERY"
            footer={
              <div className="space-y-3">
                <Link
                  to={checkoutHref}
                  className={buttonStyles({ size: 'lg', fullWidth: true })}
                >
                  Ir a pagar
                  <Icon name="arrowRight" size={18} />
                </Link>
                {!user ? (
                  <p className="text-center text-xs leading-relaxed text-tinta/60">
                    Para pagar necesitas iniciar sesión o{' '}
                    <Link
                      to="/registro?redirect=/checkout"
                      className="font-semibold text-cobalto underline-offset-2 hover:underline"
                    >
                      crear una cuenta
                    </Link>
                    .
                  </p>
                ) : (
                  <p className="flex items-center justify-center gap-1.5 text-center text-xs text-tinta/60">
                    <Icon name="lock" size={14} />
                    Pago de prueba con MockPay (sandbox)
                  </p>
                )}
              </div>
            }
          />
          <p className="mt-4 px-2 text-center text-xs leading-relaxed text-tinta/55">
            El costo de envío final se calcula en el checkout según cómo quieras recibirlo.
          </p>
        </aside>
      </div>
    </div>
  );
}
