import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, getCategories } from '../../lib/api';
import type { Category } from '../../lib/types';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Skeleton';

export function CategoryGrid() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    getCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, 'No pudimos cargar las categorías.'));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
            Explora por categoría
          </p>
          <h2 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl lg:text-5xl">
            Encuentra tu básico.
          </h2>
        </div>
        <Link
          to="/tienda"
          className="inline-flex items-center gap-1.5 self-start rounded-full text-sm font-semibold text-tinta underline-offset-4 transition-colors hover:text-cobalto hover:underline sm:self-auto"
        >
          Ver toda la tienda
          <Icon name="arrowRight" size={16} />
        </Link>
      </div>

      {error ? (
        <div className="mt-8 flex flex-col items-start gap-3 rounded-2xl border border-tinta/10 bg-[#fffdf8] p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-tinta/70">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalto hover:underline"
          >
            <Icon name="refresh" size={15} />
            Reintentar
          </button>
        </div>
      ) : !categories ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Cargando categorías">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-52 rounded-[1.5rem]" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category, index) => {
            const accent = index === 0;
            return (
              <Link
                key={category.id}
                to={`/tienda?category=${category.slug}`}
                className={`group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-[1.5rem] p-6 transition-colors duration-300 ${
                  accent
                    ? 'bg-cobalto text-hueso hover:bg-cobalto-dark'
                    : 'border border-tinta/10 bg-[#fffdf8] text-tinta hover:bg-tinta hover:text-hueso'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute -top-10 -right-8 size-28 rounded-full ${
                    accent ? 'bg-white/10' : 'bg-cobalto/8 group-hover:bg-white/10'
                  }`}
                />
                <div className="relative flex items-start justify-between gap-3">
                  <span
                    className={`font-display text-sm font-bold ${
                      accent ? 'text-hueso/70' : 'text-tinta/40 group-hover:text-hueso/55'
                    }`}
                  >
                    0{index + 1}
                  </span>
                  <span
                    className={`inline-flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${
                      accent
                        ? 'bg-hueso text-cobalto'
                        : 'border border-tinta/15 text-tinta group-hover:border-hueso/30 group-hover:text-hueso'
                    }`}
                  >
                    <Icon name="arrowRight" size={17} />
                  </span>
                </div>

                <div className="relative mt-8">
                  <h3 className="font-display text-2xl font-extrabold tracking-tight">
                    {category.name}
                  </h3>
                  {category.description ? (
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        accent ? 'text-hueso/80' : 'text-tinta/65 group-hover:text-hueso/75'
                      }`}
                    >
                      {category.description}
                    </p>
                  ) : null}
                  <p
                    className={`mt-4 text-xs font-semibold tracking-wide uppercase ${
                      accent ? 'text-hueso/75' : 'text-tinta/50 group-hover:text-hueso/65'
                    }`}
                  >
                    {category._count
                      ? `${category._count.products} ${category._count.products === 1 ? 'prenda' : 'prendas'}`
                      : 'Ver categoría'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
