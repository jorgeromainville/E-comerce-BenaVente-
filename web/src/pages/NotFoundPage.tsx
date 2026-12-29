import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useSeo } from '../hooks/useSeo';

export function NotFoundPage() {
  useSeo({
    title: 'Página no encontrada',
    description: 'La página que buscas no existe o cambió de lugar. Vuelve a la tienda BenaVente.',
    noindex: true,
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-20 text-center sm:px-8 lg:py-28">
      <p className="font-display text-7xl leading-none font-extrabold tracking-[-0.05em] text-cobalto sm:text-8xl">
        404
      </p>
      <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
        Esta página se fue de compras.
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-tinta/70">
        No encontramos lo que buscabas. Puede que el enlace haya cambiado o que la prenda ya no
        esté disponible.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/tienda" className={buttonStyles({ size: 'lg' })}>
          Ver la tienda
          <Icon name="arrowRight" size={18} />
        </Link>
        <Link to="/" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
          <Icon name="arrowLeft" size={17} />
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
