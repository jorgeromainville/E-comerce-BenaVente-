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
import {
  hasErrors,
  normalizePhone,
  sanitizeRedirect,
  validateRegisterForm,
  type FieldErrors,
} from '../logic/validation.ts';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const redirect = sanitizeRedirect(searchParams.get('redirect'));
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useSeo({
    title: 'Crear cuenta',
    description: 'Crea tu cuenta de BenaVente para seguir tus pedidos y guardar tus direcciones.',
    path: '/registro',
    noindex: true,
  });

  if (user) {
    return <Navigate to={redirect} replace />;
  }

  const loginHref =
    redirect === '/cuenta' ? '/login' : `/login?redirect=${encodeURIComponent(redirect)}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateRegisterForm({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
    });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() ? normalizePhone(phone) : undefined,
        password,
      });
      if (result.merged > 0) {
        toast.success(
          `Sumamos ${result.merged} ${result.merged === 1 ? 'prenda' : 'prendas'} de tu carrito a tu cuenta.`,
        );
      }
      toast.success('Creamos tu cuenta. ¡Bienvenido a BenaVente!');
      navigate(redirect, { replace: true });
    } catch (err) {
      if (isApiError(err) && err.statusCode === 409) {
        setFormError('Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.');
      } else {
        setFormError(
          errorMessage(err, 'No pudimos crear tu cuenta. Revisa los datos e inténtalo otra vez.'),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell backTo="/tienda" backLabel="Volver a la tienda">
      <div className="rounded-[1.75rem] border border-tinta/10 bg-[#fffdf8] p-6 shadow-[0_24px_60px_rgba(20,20,20,0.1)] sm:p-8">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Tu cuenta</p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
          Crea tu cuenta
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta/65">
          Crea tu cuenta para seguir tus pedidos.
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
          <Field label="Nombre completo" htmlFor="register-name" error={errors.fullName}>
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder="Lucía Fernández"
              value={fullName}
              invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'register-name-error' : undefined}
              onChange={(event) => setFullName(event.target.value)}
            />
          </Field>

          <Field label="Correo electrónico" htmlFor="register-email" error={errors.email}>
            <Input
              id="register-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>

          <Field
            label="Teléfono"
            htmlFor="register-phone"
            error={errors.phone}
            hint="Con código de país, por ejemplo +51999444555."
            optional
          >
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+51 999 444 555"
              value={phone}
              invalid={Boolean(errors.phone)}
              aria-describedby={
                errors.phone ? 'register-phone-error' : 'register-phone-hint'
              }
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>

          <Field
            label="Contraseña"
            htmlFor="register-password"
            error={errors.password}
            hint="Entre 8 y 72 caracteres, con al menos una mayúscula, una minúscula y un número."
          >
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Crea una contraseña segura"
              value={password}
              invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'register-password-error' : 'register-password-hint'
              }
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>

          <Field
            label="Confirmar contraseña"
            htmlFor="register-confirm"
            error={errors.confirmPassword}
          >
            <Input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </Field>

          <Button type="submit" size="lg" fullWidth loading={submitting}>
            Crear cuenta
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-tinta/65">
          ¿Ya tienes cuenta?{' '}
          <Link to={loginHref} className="font-semibold text-cobalto underline-offset-2 hover:underline">
            Entrar
          </Link>
        </p>
      </div>

      <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-tinta/55">
        <Icon name="shield" size={14} className="mt-0.5 shrink-0" />
        Tus datos solo se usan para gestionar tus pedidos y entregas en BenaVente.
      </p>
    </AuthShell>
  );
}
