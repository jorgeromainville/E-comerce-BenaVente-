import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon, type IconName } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isStaffRole, roleLabel } from '../../logic/order.ts';

interface AccountNavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

const NAV_ITEMS: AccountNavItem[] = [
  { to: '/cuenta', label: 'Resumen', icon: 'user', end: true },
  { to: '/cuenta/pedidos', label: 'Mis pedidos', icon: 'package' },
  { to: '/cuenta/direcciones', label: 'Direcciones', icon: 'mapPin' },
];

export function AccountLayout() {
  const { user, initializing, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <LoadingBlock label="Cargando tu cuenta…" />
      </div>
    );
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  const staff = isStaffRole(user.role);
  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  async function handleLogout() {
    await logout();
    toast.info('Cerraste sesión. ¡Vuelve pronto!');
    navigate('/', { replace: true });
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-10 items-center gap-2.5 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-tinta text-hueso'
        : 'text-tinta/70 hover:bg-tinta/6 hover:text-tinta'
    }`;

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <header className="flex flex-col gap-5 rounded-[1.75rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-cobalto font-display text-xl font-extrabold text-hueso"
          >
            {initials || 'B'}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
              Mi cuenta
            </p>
            <h1 className="mt-0.5 truncate font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
              {user.fullName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-tinta/60">
              <span className="truncate">{user.email}</span>
              <Badge tone={staff ? 'info' : 'neutral'}>{roleLabel(user.role)}</Badge>
            </div>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void handleLogout()} className="self-start sm:self-auto">
          <Icon name="logout" size={15} />
          Cerrar sesión
        </Button>
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[14rem_1fr] lg:gap-8">
        <nav aria-label="Secciones de tu cuenta" className="min-w-0">
          <ul className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:sticky lg:top-28 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-[1.5rem] lg:border lg:border-tinta/10 lg:bg-[#fffdf8] lg:p-3">
            {NAV_ITEMS.map((item) => (
              <li key={item.to} className="shrink-0 lg:shrink">
                <NavLink to={item.to} end={item.end} className={navLinkClass}>
                  <Icon name={item.icon} size={17} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {!staff ? (
            <div className="mt-4 hidden rounded-[1.5rem] border border-dashed border-tinta/15 p-4 text-xs leading-relaxed text-tinta/60 lg:block">
              <Icon name="shield" size={16} className="mb-1.5 text-cobalto" />
              Tus pedidos y direcciones quedan guardados en tu cuenta para la próxima compra.
            </div>
          ) : (
            <div className="mt-4 hidden rounded-[1.5rem] border border-dashed border-cobalto/30 bg-cobalto/[0.04] p-4 text-xs leading-relaxed text-tinta/70 lg:block">
              <Icon name="shield" size={16} className="mb-1.5 text-cobalto" />
              <p className="font-semibold text-tinta">Tienes un rol del equipo</p>
              <p className="mt-1">
                Gestiona pedidos, productos, inventario y ventas desde el panel de la tienda.
              </p>
              <NavLink
                to="/admin"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-tinta px-3.5 py-2 text-xs font-semibold text-hueso transition-colors hover:bg-cobalto"
              >
                <Icon name="grid" size={14} />
                Ir al panel
              </NavLink>
            </div>
          )}
        </nav>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
