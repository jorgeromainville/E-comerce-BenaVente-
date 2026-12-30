import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { createUser, errorMessage, updateUser } from '../../lib/api';
import type { AdminUser, Role } from '../../lib/types';
import {
  emptyUserForm,
  validateUserForm,
  validateUserUpdateForm,
} from '../../logic/admin.ts';
import { ROLE_LABELS } from '../../logic/order.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input, Select } from '../ui/Field';

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Usuario a editar; null para crear uno nuevo. */
  user?: AdminUser | null;
  onSaved: () => void;
}

const ROLE_ORDER: Role[] = ['ADMIN', 'CASHIER', 'WAREHOUSE', 'CUSTOMER'];

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  password: string;
  isActive: boolean;
}

function emptyState(): FormState {
  const base = emptyUserForm();
  return { ...base, phone: base.phone ?? '', isActive: true };
}

export function UserFormDialog({ open, onClose, user = null, onSaved }: UserFormDialogProps) {
  const toast = useToast();
  const editing = Boolean(user);

  const [values, setValues] = useState<FormState>(emptyState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (user) {
      setValues({
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? '',
        role: user.role,
        password: '',
        isActive: user.isActive,
      });
    } else {
      setValues(emptyState());
    }
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, user]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (editing && user) {
      const result = validateUserUpdateForm(values);
      setErrors(result.errors);
      if (hasErrors(result.errors) || !result.payload) return;

      setSaving(true);
      try {
        await updateUser(user.id, result.payload);
        toast.success(`Actualizamos la cuenta de ${result.payload.fullName}.`);
        onSaved();
        onClose();
      } catch (err) {
        setFormError(errorMessage(err, 'No pudimos actualizar el usuario. Revisa los datos e inténtalo otra vez.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    const result = validateUserForm({
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      role: values.role,
      password: values.password,
    });
    setErrors(result.errors);
    if (hasErrors(result.errors) || !result.payload) return;

    setSaving(true);
    try {
      await createUser(result.payload);
      toast.success(`Creamos la cuenta de ${result.payload.fullName}.`);
      onSaved();
      onClose();
    } catch (err) {
      setFormError(errorMessage(err, 'No pudimos crear el usuario. Revisa los datos e inténtalo otra vez.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={editing ? 'Editar usuario' : 'Nuevo usuario'}
      description={
        editing
          ? 'Actualiza los datos, el rol o el estado de la cuenta. Deja la contraseña vacía para no cambiarla.'
          : 'Crea una cuenta para un cliente o para alguien del equipo con acceso al panel.'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nombre completo"
            htmlFor="user-full-name"
            error={errors.fullName}
            className="sm:col-span-2"
          >
            <Input
              id="user-full-name"
              value={values.fullName}
              onChange={(event) => update('fullName', event.target.value)}
              invalid={Boolean(errors.fullName)}
              maxLength={120}
              placeholder="Ej. Diego Salazar"
              data-autofocus
            />
          </Field>
          <Field label="Correo electrónico" htmlFor="user-email" error={errors.email}>
            <Input
              id="user-email"
              type="email"
              value={values.email}
              onChange={(event) => update('email', event.target.value)}
              invalid={Boolean(errors.email)}
              maxLength={120}
              placeholder="persona@benavente.pe"
              autoComplete="off"
            />
          </Field>
          <Field
            label="Teléfono"
            htmlFor="user-phone"
            error={errors.phone}
            optional
            hint="Formato internacional: +51999111222."
          >
            <Input
              id="user-phone"
              value={values.phone}
              onChange={(event) => update('phone', event.target.value)}
              invalid={Boolean(errors.phone)}
              maxLength={20}
              placeholder="+51999111222"
              autoComplete="off"
            />
          </Field>
          <Field
            label="Rol"
            htmlFor="user-role"
            error={errors.role}
            hint={
              values.role === 'CUSTOMER'
                ? 'Solo compra en la tienda y gestiona su cuenta.'
                : values.role === 'ADMIN'
                  ? 'Acceso total al panel, incluidos usuarios y ajustes.'
                  : values.role === 'CASHIER'
                    ? 'Panel, pedidos y punto de venta.'
                    : 'Panel, pedidos e inventario.'
            }
          >
            <Select
              id="user-role"
              value={values.role}
              onChange={(event) => update('role', event.target.value)}
              invalid={Boolean(errors.role)}
            >
              {ROLE_ORDER.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Contraseña"
            htmlFor="user-password"
            error={errors.password}
            optional={editing}
            hint={
              editing
                ? 'Déjala vacía para conservar la contraseña actual.'
                : '8 a 72 caracteres, con mayúscula, minúscula y número.'
            }
          >
            <Input
              id="user-password"
              type="password"
              value={values.password}
              onChange={(event) => update('password', event.target.value)}
              invalid={Boolean(errors.password)}
              maxLength={72}
              placeholder={editing ? 'Sin cambios' : 'Ej. Vendedor123!'}
              autoComplete="new-password"
            />
          </Field>
        </div>

        {editing ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
              className="size-4 accent-cobalto"
            />
            Cuenta activa (puede iniciar sesión)
          </label>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-tinta/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
