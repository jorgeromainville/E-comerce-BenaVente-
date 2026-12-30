import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonStyles } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Logo } from '../../components/ui/Logo';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  adminHomePath,
  adminNavFor,
  adminSectionForPath,
  canAccessAdmin,
  canAccessAdminPath,
} from '../../logic/admin.ts';
import { roleLabel } from '../../logic/order.ts';

export function AdminLayout() {
  const { user, initializing, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
        <LoadingBlock label="Cargando panel…" />
      </div>
    );
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  if (!canAccessAdmin(user.role)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-hueso px-5 py-16 text-center">
        <Logo className="mb-8" />
        <div className="w-full max-w-md rounded-[1.75rem] border border-tinta/10 bg-[#fffdf8] p-7 shadow-[0_24px_60px_rgba(20,20,20,0.08)]">
          <span
            aria-hidden="true"
            className="mx-auto flex size-12 items-center justify-center rounded-full bg-tinta/6 text-tinta"
          >
            <Icon name="lock" size={22} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-tinta">
            Acceso restringido
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-tinta/65">
            El panel de gestión es solo para el equipo de BenaVente. Tu cuenta de cliente puede
            revisar pedidos y direcciones desde tu cuenta.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/cuenta" className={buttonStyles({ size: 'md' })}>
              Ir a mi cuenta
            </Link>
            <Link to="/" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              Volver a la tienda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const nav = adminNavFor(user.role);
  const allowed = canAccessAdminPath(user.role, location.pathname);
  const section = adminSectionForPath(location.pathname);
  const home = adminHomePath(user.role);

  async function handleLogout() {
    await logout();
    toast.info('Cerraste sesión. ¡Vuelve pronto!');
    navigate('/', { replace: true });
  }

  const sideNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      isActive ? 'bg-tinta text-hueso' : 'text-tinta/70 hover:bg-tinta/6 hover:text-tinta'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
      isActive ? 'bg-tinta text-hueso' : 'border border-tinta/10 bg-[#fffdf8] text-tinta/70'
    }`;

  return (
    <div className="min-h-dvh bg-hueso">
      <header className="sticky top-0 z-40 border-b border-tinta/10 bg-hueso/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[92rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Logo />
          <Badge tone="cobalto" className="hidden sm:inline-flex">
            Panel
          </Badge>

          <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/"
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-tinta/70 transition-colors hover:bg-tinta/6 hover:text-tinta"
              title="Ver tienda"
            >
              <Icon name="store" size={16} />
              <span className="hidden md:inline">Ver tienda</span>
            </Link>
            <div className="hidden min-w-0 text-right sm:block">
              <p className="max-w-[11rem] truncate text-sm leading-tight font-semibold text-tinta">
                {user.fullName}
              </p>
              <p className="text-[11px] leading-tight text-tinta/55">{roleLabel(user.role)}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleLogout()}
              aria-label="Cerrar sesión"
            >
              <Icon name="logout" size={15} />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[92rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid items-start gap-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-8">
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav
              aria-label="Navegación del panel"
              className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-3"
            >
              <ul className="flex flex-col gap-1">
                {nav.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={sideNavClass}>
                      <Icon name={item.icon} size={17} />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-3 rounded-[1.5rem] border border-dashed border-tinta/15 p-4 text-xs leading-relaxed text-tinta/60">
              <p className="font-semibold text-tinta">Sesión de equipo</p>
              <p className="mt-1 break-all">{user.email}</p>
              <p className="mt-1">{roleLabel(user.role)}</p>
            </div>
          </aside>

          <div className="min-w-0">
            <nav
              aria-label="Secciones del panel"
              className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden"
            >
              {nav.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={mobileNavClass}>
                  <Icon name={item.icon} size={15} />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {allowed ? (
              <Outlet />
            ) : section === null ? (
              <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-8 text-center">
                <span
                  aria-hidden="true"
                  className="mx-auto flex size-12 items-center justify-center rounded-full bg-tinta/6 text-tinta/70"
                >
                  <Icon name="search" size={22} />
                </span>
                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-tinta">
                  No encontramos esta página del panel
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-tinta/65">
                  Revisa la dirección o vuelve al resumen para seguir gestionando la tienda.
                </p>
                <Link to={home} className={buttonStyles({ size: 'md', className: 'mt-5' })}>
                  Ir al resumen
                </Link>
              </div>
            ) : (
              <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-8 text-center">
                <span
                  aria-hidden="true"
                  className="mx-auto flex size-12 items-center justify-center rounded-full bg-cobalto/10 text-cobalto"
                >
                  <Icon name="shield" size={22} />
                </span>
                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-tinta">
                  Sección no disponible para tu rol
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-tinta/65">
                  Tu rol es <strong>{roleLabel(user.role)}</strong>. Usa la navegación para ir a
                  las secciones que tienes permitidas.
                </p>
                <Link to={home} className={buttonStyles({ size: 'md', className: 'mt-5' })}>
                  Ir al resumen
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
