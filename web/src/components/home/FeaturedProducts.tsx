import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, getProducts } from '../../lib/api';
import type { Paginated, Product } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';
import { Button, buttonStyles } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { ProductGridSkeleton } from '../ui/Skeleton';

export function FeaturedProducts() {
  const [data, setData] = useState<Paginated<Product> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    const query = new URLSearchParams({ featured: 'true', limit: '8', sort: 'newest' });
    getProducts(query)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, 'No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez.'));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const products = data?.items ?? [];

  return (
    <section className="bg-hueso-dark/35">
      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
              Selección BenaVente
            </p>
            <h2 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl lg:text-5xl">
              Los favoritos de la tienda.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-tinta/65 sm:text-base">
              Polos, casacas, pantalones y accesorios para empezar a armar tu día a día.
            </p>
          </div>
          <Link
            to="/tienda"
            className={buttonStyles({ variant: 'secondary', className: 'self-start sm:self-auto' })}
          >
            Ver toda la tienda
            <Icon name="arrowRight" size={16} />
          </Link>
        </div>

        <div className="mt-9">
          {error ? (
            <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700">
                <Icon name="alert" size={22} />
              </span>
              <p className="max-w-md text-sm leading-relaxed text-tinta/75">{error}</p>
              <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
                <Icon name="refresh" size={16} />
                Reintentar
              </Button>
            </div>
          ) : !data ? (
            <ProductGridSkeleton count={4} />
          ) : products.length === 0 ? (
            <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-12 text-center">
              <p className="text-sm text-tinta/70">Estamos actualizando la selección. Mira el catálogo completo.</p>
              <Link to="/tienda" className={buttonStyles({ className: 'mt-4' })}>
                Ver la tienda
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 2} />
              ))}
            </div>
          )}
        </div>

        {products.length > 0 ? (
          <div className="mt-10 flex justify-center lg:hidden">
            <Link to="/tienda" className={buttonStyles({ variant: 'dark' })}>
              Ver toda la tienda
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
