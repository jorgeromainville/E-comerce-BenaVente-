import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { buttonStyles } from '../ui/Button';
import { Icon } from '../ui/Icon';

export function Editorial() {
  const { settings } = useSettings();

  const facts = [
    'Algodón pima peruano en nuestros polos.',
    `Precios en soles con IGV (${settings.taxRate} %) incluido y equivalencia en dólares.`,
    `Atención directa: ${settings.storeEmail} · ${settings.storePhone}.`,
  ];

  return (
    <section id="nosotros" className="scroll-mt-24">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-24">
        <div className="relative order-2 lg:order-1">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-hueso-dark shadow-[0_24px_60px_rgba(20,20,20,0.14)]">
            <img
              src="/images/editorial-taller.webp"
              alt="Costurera peruana trabajando algodón pima en un taller de confección"
              width={1600}
              height={1067}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute -bottom-5 -right-3 hidden h-24 w-24 rounded-[1.5rem] bg-cobalto sm:block lg:-right-5"
          >
            <span className="flex h-full w-full items-center justify-center font-display text-4xl font-extrabold text-hueso">
              B
            </span>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
            Nuestra forma de hacer las cosas
          </p>
          <h2 className="mt-3 font-display text-3xl leading-[1.05] font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl lg:text-5xl">
            Confeccionado con calma, pensado para durar.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-tinta/70">
            En BenaVente hacemos ropa funcional para el día a día. Nuestros polos parten de
            algodón pima peruano, suave y de caída limpia; las casacas, pantalones y accesorios
            están pensados para acompañarte en el clima de la costa y la sierra.
          </p>
          <p className="mt-4 text-base leading-relaxed text-tinta/70">
            Preferimos un catálogo corto y honesto: prendas que combinan entre sí, con su precio
            claro en soles y su equivalencia en dólares.
          </p>

          <ul className="mt-7 space-y-3">
            {facts.map((fact) => (
              <li key={fact} className="flex items-start gap-3 text-sm leading-relaxed text-tinta/80">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-cobalto text-hueso">
                  <Icon name="check" size={12} strokeWidth={2.4} />
                </span>
                {fact}
              </li>
            ))}
          </ul>

          <Link to="/tienda" className={buttonStyles({ className: 'mt-8' })}>
            Ver la tienda
            <Icon name="arrowRight" size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
