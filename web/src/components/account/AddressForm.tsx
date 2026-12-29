import { useState, type FormEvent } from 'react';
import { errorMessage } from '../../lib/api';
import type { Address, AddressPayload } from '../../lib/types';
import {
  hasErrors,
  validateAddressForm,
  type AddressFormValues,
  type FieldErrors,
} from '../../logic/validation.ts';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { Icon } from '../ui/Icon';

interface AddressFormProps {
  initial?: Address | null;
  onSubmit: (payload: AddressPayload) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  idPrefix?: string;
}

export function AddressForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel = 'Guardar dirección',
  idPrefix = 'address',
}: AddressFormProps) {
  const [values, setValues] = useState<AddressFormValues>({
    label: initial?.label ?? '',
    recipientName: initial?.recipientName ?? '',
    phone: initial?.phone ?? '',
    line1: initial?.line1 ?? '',
    line2: initial?.line2 ?? '',
    district: initial?.district ?? '',
    city: initial?.city ?? 'Lima',
    region: initial?.region ?? 'Lima',
    reference: initial?.reference ?? '',
    isDefault: initial?.isDefault ?? false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof AddressFormValues>(key: K, value: AddressFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateAddressForm(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    setApiError(null);
    try {
      const payload: AddressPayload = {
        label: values.label.trim() || undefined,
        recipientName: values.recipientName.trim(),
        phone: values.phone.trim(),
        line1: values.line1.trim(),
        line2: values.line2.trim() || undefined,
        district: values.district.trim() || undefined,
        city: values.city.trim(),
        region: values.region.trim() || undefined,
        reference: values.reference.trim() || undefined,
        isDefault: values.isDefault,
      };
      await onSubmit(payload);
    } catch (err) {
      setApiError(errorMessage(err, 'No pudimos guardar la dirección. Inténtalo otra vez.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {apiError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <p className="leading-snug">{apiError}</p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Etiqueta" htmlFor={`${idPrefix}-label`} error={errors.label} hint="Ej. Casa, Oficina" optional>
          <Input
            id={`${idPrefix}-label`}
            type="text"
            placeholder="Casa"
            value={values.label}
            invalid={Boolean(errors.label)}
            onChange={(event) => update('label', event.target.value)}
          />
        </Field>
        <Field label="Teléfono de contacto" htmlFor={`${idPrefix}-phone`} error={errors.phone}>
          <Input
            id={`${idPrefix}-phone`}
            type="tel"
            autoComplete="tel"
            placeholder="+51 999 444 555"
            value={values.phone}
            invalid={Boolean(errors.phone)}
            onChange={(event) => update('phone', event.target.value)}
          />
        </Field>
      </div>

      <Field label="¿Quién recibe?" htmlFor={`${idPrefix}-recipient`} error={errors.recipientName}>
        <Input
          id={`${idPrefix}-recipient`}
          type="text"
          autoComplete="name"
          placeholder="Lucía Fernández"
          value={values.recipientName}
          invalid={Boolean(errors.recipientName)}
          onChange={(event) => update('recipientName', event.target.value)}
        />
      </Field>

      <Field label="Dirección" htmlFor={`${idPrefix}-line1`} error={errors.line1} hint="Avenida, calle y número.">
        <Input
          id={`${idPrefix}-line1`}
          type="text"
          autoComplete="address-line1"
          placeholder="Av. José Pardo 410"
          value={values.line1}
          invalid={Boolean(errors.line1)}
          onChange={(event) => update('line1', event.target.value)}
        />
      </Field>

      <Field label="Departamento, piso o interior" htmlFor={`${idPrefix}-line2`} error={errors.line2} optional>
        <Input
          id={`${idPrefix}-line2`}
          type="text"
          autoComplete="address-line2"
          placeholder="Dpto. 502"
          value={values.line2}
          invalid={Boolean(errors.line2)}
          onChange={(event) => update('line2', event.target.value)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Distrito" htmlFor={`${idPrefix}-district`} error={errors.district} optional>
          <Input
            id={`${idPrefix}-district`}
            type="text"
            placeholder="Miraflores"
            value={values.district}
            invalid={Boolean(errors.district)}
            onChange={(event) => update('district', event.target.value)}
          />
        </Field>
        <Field label="Ciudad" htmlFor={`${idPrefix}-city`} error={errors.city}>
          <Input
            id={`${idPrefix}-city`}
            type="text"
            autoComplete="address-level2"
            placeholder="Lima"
            value={values.city}
            invalid={Boolean(errors.city)}
            onChange={(event) => update('city', event.target.value)}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Región" htmlFor={`${idPrefix}-region`} error={errors.region} optional>
          <Input
            id={`${idPrefix}-region`}
            type="text"
            autoComplete="address-level1"
            placeholder="Lima"
            value={values.region}
            invalid={Boolean(errors.region)}
            onChange={(event) => update('region', event.target.value)}
          />
        </Field>
        <Field label="Referencia" htmlFor={`${idPrefix}-reference`} error={errors.reference} optional>
          <Input
            id={`${idPrefix}-reference`}
            type="text"
            placeholder="Frente al parque"
            value={values.reference}
            invalid={Boolean(errors.reference)}
            onChange={(event) => update('reference', event.target.value)}
          />
        </Field>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-tinta/12 bg-hueso-dark/35 px-3.5 py-3 text-sm text-tinta">
        <input
          type="checkbox"
          checked={values.isDefault}
          onChange={(event) => update('isDefault', event.target.checked)}
          className="mt-0.5 size-4 accent-cobalto"
        />
        <span>
          <span className="font-semibold">Usar como dirección predeterminada</span>
          <span className="block text-xs text-tinta/60">
            La elegiremos primero cuando hagas un pedido con envío a domicilio.
          </span>
        </span>
      </label>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
