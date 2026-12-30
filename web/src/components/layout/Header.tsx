import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCents, toCents } from '../../logic/money.ts';
import { isStaffRole } from '../../logic/order.ts';
import { CurrencyToggle } from '../ui/CurrencyToggle';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { MobileMenu } from './MobileMenu';

const NAV_LINKS: Array<{ label: string; to: string; end?: boolean }> = [
  { label: 'Inicio', to: '/', end: true },
  { label: 'Tienda', to: '/tienda' },
  { label: 'Nosotros', to: '/#nosotros' },
  { label: 'Ayuda', to: '/#ayuda' },
];

export function Header() {
  const { settings, currency, setCurrency } = useSettings();
  const { user } = useAuth();
  const { itemCount, openCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');
  const cartBadge = itemCount > 99 ? '99+' : String(itemCount);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/tienda?search=${encodeURIComponent(query)}` : '/tienda');
  }

  return (
    <>
      <div className="bg-tinta text-hueso">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-2 text-[11px] font-medium tracking-wide sm:px-8 sm:text-xs lg:px-10">
          <p>
            Envío gratis a domicilio desde{' '}
            <strong className="font-bold text-white">{freeShippingLabel}</strong>
          </p>
          <p className="hidden text-hueso/75 sm:block">
            Recojo en tienda: {settings.pickupAddress}
          </p>
          <p className="hidden text-hueso/60 lg:block">Pago de prueba con MockPay</p>
        </div>
      </div>

      <header
        className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
          scrolled
            ? 'border-tinta/10 bg-hueso/92 shadow-[0_8px_28px_rgba(20,20,20,0.06)] backdrop-blur-md'
            : 'border-transparent bg-hueso'
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-5 sm:h-[4.5rem] sm:gap-4 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="-ml-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-tinta transition-colors hover:bg-tinta/6 lg:hidden"
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <Icon name="menu" size={22} />
          </button>

          <Logo />

          <nav aria-label="Navegación principal" className="ml-4 hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((link) =>
              link.to.includes('#') ? (
                <Link
                  key={link.to}
                  to={link.to}
                  className="rounded-full px-3.5 py-2 text-sm font-medium text-tinta/70 transition-colors hover:bg-tinta/6 hover:text-tinta"
                >
                  {link.label}
                </Link>
              ) : (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `rounded-full px-3.5 py-2 text-sm transition-colors ${
                      isActive
                        ? 'bg-tinta/8 font-semibold text-tinta'
                        : 'font-medium text-tinta/70 hover:bg-tinta/6 hover:text-tinta'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="relative hidden lg:block"
            >
              <label htmlFor="header-search" className="sr-only">
                Buscar productos
              </label>
              <Icon
                name="search"
                size={17}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/50"
              />
              <input
                id="header-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Busca polos, casacas, pantalones…"
                className="h-10 w-52 rounded-full border border-tinta/15 bg-[#fffdf8] pr-4 pl-10 text-sm text-tinta transition-[width,border-color] placeholder:text-tinta/45 focus:w-64 focus:border-cobalto focus:outline-none xl:w-60"
                autoComplete="off"
              />
            </form>

            <div className="hidden shrink-0 sm:flex">
              <CurrencyToggle currency={currency} onChange={setCurrency} />
            </div>

            {user && isStaffRole(user.role) ? (
              <Link
                to="/admin"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-tinta px-3 text-sm font-semibold text-hueso transition-colors hover:bg-cobalto xl:px-3.5"
                aria-label="Ir al panel de gestión"
                title="Panel de gestión"
              >
                <Icon name="grid" size={17} />
                <span className="hidden xl:inline">Panel</span>
              </Link>
            ) : null}

            <Link
              to={user ? '/cuenta' : '/login'}
              className="inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-tinta transition-colors hover:bg-tinta/6 xl:w-auto xl:px-3.5"
              aria-label={user ? `Mi cuenta (${user.fullName})` : 'Iniciar sesión'}
              title={user ? 'Mi cuenta' : 'Iniciar sesión'}
            >
              <Icon name="user" size={21} />
              <span className="hidden text-sm font-semibold xl:inline">
                {user ? user.fullName.split(' ')[0] : 'Entrar'}
              </span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-tinta transition-colors hover:bg-tinta/6"
              aria-label={`Abrir carrito (${itemCount} ${itemCount === 1 ? 'prenda' : 'prendas'})`}
            >
              <Icon name="bag" size={21} />
              {itemCount > 0 ? (
                <span className="absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cobalto px-1 text-[11px] leading-none font-bold text-hueso">
                  {cartBadge}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
