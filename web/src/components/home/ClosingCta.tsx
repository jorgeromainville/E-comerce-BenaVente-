import { Link } from 'react-router-dom';
import { buttonStyles } from '../ui/Button';
import { Icon } from '../ui/Icon';

export function ClosingCta() {
  return (
    <section className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 lg:px-10 lg:pb-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-cobalto px-6 py-12 text-hueso sm:px-10 sm:py-16 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full border-[28px] border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-24 size-40 rounded-full bg-white/8"
        />
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.18em] text-hueso/75 uppercase">
              Tu próximo básico te espera
            </p>
            <h2 className="mt-3 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-4xl lg:text-5xl">
              ¿Listo para tu próximo básico?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-hueso/80 sm:text-base">
              Explora el catálogo completo, elige tus tallas y recibe tu pedido en casa o
              recógelo en Miraflores.
            </p>
          </div>
          <Link
            to="/tienda"
            className={buttonStyles({
              variant: 'light',
              size: 'lg',
              className: 'self-start shadow-[0_14px_34px_rgba(0,0,0,0.2)] lg:self-auto',
            })}
          >
            Ir a la tienda
            <Icon name="arrowRight" size={19} />
          </Link>
        </div>
      </div>
    </section>
  );
}
