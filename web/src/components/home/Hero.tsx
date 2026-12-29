import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { formatCents, toCents } from '../../logic/money.ts';
import { buttonStyles } from '../ui/Button';
import { Icon } from '../ui/Icon';

export function Hero() {
  const { settings } = useSettings();
  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 size-[30rem] rounded-full bg-cobalto/7 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-8rem] left-[-6rem] size-80 rounded-full bg-hueso-dark/80 blur-2xl"
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pt-8 pb-14 sm:px-8 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-10 lg:pt-16 lg:pb-24">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-tinta/12 bg-[#fffdf8]/70 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.16em] text-tinta uppercase sm:text-xs">
            <span className="size-1.5 rounded-full bg-cobalto" aria-hidden="true" />
            Ropa funcional hecha en Perú
          </p>

          <h1 className="mt-5 font-display text-[2.7rem] leading-[0.94] font-extrabold tracking-[-0.04em] text-tinta sm:text-6xl lg:text-7xl xl:text-[5.1rem]">
            Hecho para tu{' '}
            <span className="relative inline-block text-cobalto">
              día a día
              <svg
                aria-hidden="true"
                viewBox="0 0 300 20"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full text-cobalto/35 sm:-bottom-3 sm:h-4"
              >
                <path
                  d="M4 14 C 60 4, 120 18, 180 8 S 270 6, 296 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-tinta/70 sm:text-lg">
            Polos de algodón pima, casacas pensadas para el clima de la costa y la sierra,
            y pantalones cómodos para moverse. Precios en soles con equivalencia en dólares.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/tienda" className={buttonStyles({ size: 'lg' })}>
              Ver la tienda
              <Icon name="arrowRight" size={19} />
            </Link>
            <Link to="/#nosotros" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
              Conoce la marca
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-tinta/65 sm:text-sm">
            <li className="inline-flex items-center gap-1.5">
              <Icon name="check" size={15} className="text-cobalto" />
              IGV incluido
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Icon name="check" size={15} className="text-cobalto" />
              Envío gratis desde {freeShippingLabel}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Icon name="check" size={15} className="text-cobalto" />
              Recojo en Miraflores
            </li>
          </ul>
        </div>

        <div className="animate-rise relative" style={{ animationDelay: '90ms' }}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-hueso-dark shadow-[0_30px_80px_rgba(20,20,20,0.18)] sm:rounded-[2.5rem]">
            <img
              src="/images/hero-benavente.webp"
              alt="Dos modelos con ropa funcional BenaVente en una azotea limeña al atardecer"
              width={1920}
              height={1080}
              decoding="async"
              {...{ fetchpriority: 'high' }}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-tinta/35 via-transparent to-transparent"
            />
            <span className="absolute top-4 right-4 rounded-full bg-cobalto px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-hueso shadow-lg sm:top-5 sm:right-5 sm:text-xs">
              Ropa funcional · Perú
            </span>
          </div>

          <div className="absolute -bottom-5 left-3 hidden items-center gap-3 rounded-2xl border border-tinta/10 bg-hueso/95 px-4 py-3 shadow-[0_18px_40px_rgba(20,20,20,0.16)] backdrop-blur-sm sm:flex lg:-left-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cobalto text-hueso">
              <Icon name="store" size={19} />
            </span>
            <div>
              <p className="text-sm font-bold text-tinta">Recojo en tienda</p>
              <p className="text-xs text-tinta/65">{settings.pickupAddress}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
