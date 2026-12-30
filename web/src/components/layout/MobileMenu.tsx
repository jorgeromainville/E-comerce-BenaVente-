import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';
import { CurrencyToggle } from '../ui/CurrencyToggle';
import { Icon } from '../ui/Icon';
import { Input } from '../ui/Field';
import { SidePanel } from '../ui/SidePanel';
import { isStaffRole } from '../../logic/order.ts';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

const LINKS: Array<{ label: string; to: string }> = [
  { label: 'Inicio', to: '/' },
  { label: 'Tienda', to: '/tienda' },
  { label: 'Nosotros', to: '/#nosotros' },
  { label: 'Ayuda', to: '/#ayuda' },
];

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { settings, currency, setCurrency } = useSettings();
  const { user, logout } = useAuth();
  const { itemCount, openCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    onClose();
    navigate(query ? `/tienda?search=${encodeURIComponent(query)}` : '/tienda');
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    onClose();
    toast.info('Cerraste sesión. ¡Vuelve pronto!');
    navigate('/');
  }

  function handleOpenCart() {
    onClose();
    openCart();
  }

  return (
    <div id="mobile-menu">
      <SidePanel open={open} onClose={onClose} title="Menú" widthClass="max-w-sm">
        <div className="flex flex-col gap-6">
          <form onSubmit={handleSearch} role="search" className="flex gap-2">
            <label htmlFor="mobile-search" className="sr-only">
              Buscar productos
            </label>
            <Input
              id="mobile-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Busca polos, casacas, pantalones…"
              autoComplete="off"
              className="rounded-full"
            />
            <Button type="submit" size="md" aria-label="Buscar" className="shrink-0 px-4">
              <Icon name="search" size={18} />
            </Button>
          </form>

          <nav aria-label="Navegación móvil">
            <ul className="flex flex-col">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-3 py-3 font-display text-lg font-bold text-tinta transition-colors hover:bg-tinta/6"
                  >
                    {link.label}
                    <Icon name="arrowRight" size={17} className="text-tinta/40" />
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left font-display text-lg font-bold text-tinta transition-colors hover:bg-tinta/6"
                >
                  <span>
                    Tu carrito{' '}
                    <span className="ml-1 rounded-full bg-cobalto px-2 py-0.5 text-xs font-bold text-hueso">
                      {itemCount}
                    </span>
                  </span>
                  <Icon name="bag" size={19} className="text-tinta/55" />
                </button>
              </li>
            </ul>
          </nav>

          <div className="rounded-2xl border border-tinta/10 bg-[#fffdf8] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-tinta">Moneda</span>
              <CurrencyToggle currency={currency} onChange={setCurrency} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-tinta/60">
              Cambia cómo ves los precios. El pedido se registra en soles (PEN).
            </p>
          </div>

          <div className="border-t border-tinta/10 pt-5">
            {user ? (
              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-tinta/55 uppercase">
                    Tu cuenta
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-tinta">{user.fullName}</p>
                  <p className="text-xs text-tinta/60">{user.email}</p>
                </div>
                {isStaffRole(user.role) ? (
                  <Link
                    to="/admin"
                    onClick={onClose}
                    className="flex items-center justify-center gap-2 rounded-full bg-tinta px-4 py-2.5 text-center text-sm font-semibold text-hueso transition-colors hover:bg-cobalto"
                  >
                    <Icon name="grid" size={16} />
                    Ir al panel de gestión
                  </Link>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/cuenta"
                    onClick={onClose}
                    className="rounded-full border border-tinta/20 px-4 py-2.5 text-center text-sm font-semibold text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso"
                  >
                    Mi cuenta
                  </Link>
                  <Link
                    to="/cuenta/pedidos"
                    onClick={onClose}
                    className="rounded-full border border-tinta/20 px-4 py-2.5 text-center text-sm font-semibold text-tinta transition-colors hover:border-tinta hover:bg-tinta hover:text-hueso"
                  >
                    Mis pedidos
                  </Link>
                </div>
                <Button variant="ghost" onClick={() => void handleLogout()} loading={loggingOut}>
                  <Icon name="logout" size={17} />
                  Cerrar sesión
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <Button
                  fullWidth
                  onClick={() => {
                    onClose();
                    navigate('/login');
                  }}
                >
                  Entrar
                </Button>
                <Button
                  fullWidth
                  variant="secondary"
                  onClick={() => {
                    onClose();
                    navigate('/registro');
                  }}
                >
                  Crear cuenta
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-hueso-dark/50 p-4 text-xs leading-relaxed text-tinta/70">
            <p className="font-semibold text-tinta">¿Necesitas ayuda?</p>
            <p className="mt-1">{settings.storeEmail}</p>
            <p>{settings.storePhone}</p>
            <p className="mt-1">Recojo: {settings.pickupAddress}</p>
          </div>
        </div>
      </SidePanel>
    </div>
  );
}
