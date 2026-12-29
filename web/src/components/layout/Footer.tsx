import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { formatCents, toCents } from '../../logic/money.ts';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';

const SHOP_LINKS: Array<{ label: string; to: string }> = [
  { label: 'Inicio', to: '/' },
  { label: 'Toda la tienda', to: '/tienda' },
  { label: 'Polos', to: '/tienda?category=polos' },
  { label: 'Casacas', to: '/tienda?category=casacas' },
  { label: 'Pantalones', to: '/tienda?category=pantalones' },
  { label: 'Accesorios', to: '/tienda?category=accesorios' },
];

const ACCOUNT_LINKS: Array<{ label: string; to: string }> = [
  { label: 'Entrar', to: '/login' },
  { label: 'Crear cuenta', to: '/registro' },
  { label: 'Mis pedidos', to: '/cuenta/pedidos' },
  { label: 'Mis direcciones', to: '/cuenta/direcciones' },
];

export function Footer() {
  const { settings } = useSettings();
  const shippingLabel = formatCents(toCents(settings.shippingCost), 'PEN');
  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');
  const instagramHandle = settings.instagram.replace(/^@/, '');
  const year = new Date().getFullYear();

  return (
    <footer id="ayuda" className="scroll-mt-24 border-t border-tinta/10 bg-hueso-dark/45">
      <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 lg:px-10 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-tinta/70">
              Ropa funcional peruana para el día a día: polos de algodón pima, casacas,
              pantalones y accesorios.
            </p>
            <a
              href={`https://instagram.com/${instagramHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-tinta/20 px-3.5 py-2 text-xs font-semibold text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso"
            >
              <Icon name="instagram" size={16} />
              {settings.instagram}
              <Icon name="external" size={13} />
            </a>
          </div>

          <nav aria-label="Enlaces de tienda">
            <h2 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
              Tienda
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-tinta/70">
              {SHOP_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition-colors hover:text-cobalto">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
              Ayuda y contacto
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-tinta/70">
              <li className="flex gap-2.5">
                <Icon name="mapPin" size={17} className="mt-0.5 shrink-0 text-cobalto" />
                <span>
                  <strong className="block font-semibold text-tinta">Recojo en tienda</strong>
                  {settings.pickupAddress}
                </span>
              </li>
              <li className="flex gap-2.5">
                <Icon name="truck" size={17} className="mt-0.5 shrink-0 text-cobalto" />
                <span>
                  Envío a domicilio {shippingLabel} · gratis desde {freeShippingLabel}
                </span>
              </li>
              <li className="flex gap-2.5">
                <Icon name="mail" size={17} className="mt-0.5 shrink-0 text-cobalto" />
                <a href={`mailto:${settings.storeEmail}`} className="hover:text-cobalto">
                  {settings.storeEmail}
                </a>
              </li>
              <li className="flex gap-2.5">
                <Icon name="phone" size={17} className="mt-0.5 shrink-0 text-cobalto" />
                <a href={`tel:${settings.storePhone.replace(/\s+/g, '')}`} className="hover:text-cobalto">
                  {settings.storePhone}
                </a>
              </li>
              <li className="flex gap-2.5">
                <Icon name="shield" size={17} className="mt-0.5 shrink-0 text-cobalto" />
                <span>Pago de prueba con MockPay (sandbox)</span>
              </li>
            </ul>
          </div>

          <nav aria-label="Enlaces de cuenta">
            <h2 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
              Tu cuenta
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-tinta/70">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition-colors hover:text-cobalto">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-tinta/10 pt-6 text-xs leading-relaxed text-tinta/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.storeName}. Hecho en Perú.
          </p>
          <p>
            Precios en soles con IGV ({settings.taxRate} %) incluido. Equivalencia en dólares
            referencial.
          </p>
        </div>
      </div>
    </footer>
  );
}
