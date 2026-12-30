import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/layout/AuthShell';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import { Icon } from '../components/ui/Icon';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSeo } from '../hooks/useSeo';
import { errorMessage, isApiError } from '../lib/api';
import { isStaffRole } from '../logic/order.ts';
import {
  hasErrors,
  sanitizeRedirect,
  validateLoginForm,
  type FieldErrors,
} from '../logic/validation.ts';

const DEMO_EMAIL = 'cliente@benavente.pe';
const DEMO_PASSWORD = 'Cliente123!';

const TEAM_ACCOUNTS = [
  { role: 'Administración', email: 'admin@benavente.pe', password: 'Admin123!' },
  { role: 'Ventas', email: 'vendedor@benavente.pe', password: 'Vendedor123!' },
  { role: 'Almacén', email: 'almacen@benavente.pe', password: 'Almacen123!' },
];

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const safeRedirect = rawRedirect ? sanitizeRedirect(rawRedirect, '') : '';
  const redirect = safeRedirect || '/cuenta';
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useSeo({
    title: 'Iniciar sesión',
    description: 'Entra a tu cuenta de BenaVente para ver tus pedidos y pagar más rápido.',
    path: '/login',
    noindex: true,
  });

  function destinationFor(role: string): string {
    if (safeRedirect) return safeRedirect;
    return isStaffRole(role) ? '/admin' : '/cuenta';
  }

  if (user) {
    return <Navigate to={destinationFor(user.role)} replace />;
  }

  const registerHref =
    redirect === '/cuenta' ? '/registro' : `/registro?redirect=${encodeURIComponent(redirect)}`;

  async function performLogin(emailValue: string, passwordValue: string) {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await login(emailValue, passwordValue);
      if (result.merged > 0) {
        toast.success(
          `Sumamos ${result.merged} ${result.merged === 1 ? 'prenda' : 'prendas'} de tu carrito a tu cuenta.`,
        );
      }
      toast.success(`Hola de nuevo, ${result.user.fullName.split(' ')[0]}.`);
      navigate(destinationFor(result.user.role), { replace: true });
    } catch (err) {
      if (isApiError(err) && (err.statusCode === 401 || err.statusCode === 400)) {
        setFormError('Correo o contraseña incorrectos. Revisa tus datos e inténtalo otra vez.');
      } else {
        setFormError(
          errorMessage(err, 'No pudimos iniciar sesión. Revisa tu conexión e inténtalo otra vez.'),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLoginForm({ email, password });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    void performLogin(email, password);
  }

  function handleDemoLogin() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrors({});
    void performLogin(DEMO_EMAIL, DEMO_PASSWORD);
  }

  return (
    <AuthShell backTo="/tienda" backLabel="Volver a la tienda">
      <div className="rounded-[1.75rem] border border-tinta/10 bg-[#fffdf8] p-6 shadow-[0_24px_60px_rgba(20,20,20,0.1)] sm:p-8">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Tu cuenta</p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
          Hola de nuevo
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta/65">
          Entra para ver tus pedidos, guardar tus direcciones y pagar más rápido.
        </p>

        {formError ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
            <p className="leading-snug">{formError}</p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
          <Field label="Correo electrónico" htmlFor="login-email" error={errors.email}>
            <Input
              id="login-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>

          <Field label="Contraseña" htmlFor="login-password" error={errors.password}>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                value={password}
                invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-tinta/55 transition-colors hover:bg-tinta/6 hover:text-tinta"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={showPassword}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
          </Field>

          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-tinta/55">
            <Icon name="info" size={14} className="mt-0.5 shrink-0" />
            ¿Olvidaste tu contraseña? Pide el restablecimiento al equipo de la tienda.
          </p>

          <Button type="submit" size="lg" fullWidth loading={submitting}>
            Entrar
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-tinta/65">
          ¿No tienes cuenta?{' '}
          <Link to={registerHref} className="font-semibold text-cobalto underline-offset-2 hover:underline">
            Crear cuenta
          </Link>
        </p>
      </div>

      <section
        aria-labelledby="demo-access-title"
        className="mt-4 rounded-[1.75rem] border border-dashed border-cobalto/35 bg-cobalto/[0.04] p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cobalto text-hueso">
            <Icon name="sparkles" size={17} />
          </span>
          <div className="min-w-0">
            <h2 id="demo-access-title" className="font-display text-lg font-bold text-tinta">
              Accesos de prueba
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-tinta/65">
              Cuentas listas para explorar la tienda y el panel de gestión.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-tinta/10 bg-[#fffdf8] px-3.5 py-3">
          <p className="text-[11px] font-semibold tracking-wide text-tinta/50 uppercase">
            Cliente
          </p>
          <p className="mt-1 font-mono text-xs break-all text-tinta sm:text-sm">
            {DEMO_EMAIL} <span className="text-tinta/35">/</span> {DEMO_PASSWORD}
          </p>
        </div>

        <Button
          variant="dark"
          fullWidth
          className="mt-3"
          onClick={handleDemoLogin}
          loading={submitting}
        >
          <Icon name="sparkles" size={16} />
          Entrar como cliente de prueba
        </Button>

        <details className="group mt-4">
          <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-lg py-1 text-xs font-semibold text-tinta/70 transition-colors hover:text-tinta">
            Cuentas del equipo
            <Icon name="chevronDown" size={15} className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-2 space-y-1.5 text-xs text-tinta/65">
            {TEAM_ACCOUNTS.map((account) => (
              <li key={account.email} className="flex flex-col gap-0.5 rounded-lg bg-[#fffdf8]/70 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-semibold text-tinta">{account.role}</span>
                <span className="font-mono break-all">
                  {account.email} / {account.password}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-tinta/55">
            Entran directo al panel de gestión con su rol.
          </p>
        </details>
      </section>
    </AuthShell>
  );
}
