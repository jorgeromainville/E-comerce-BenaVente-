import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { Button } from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import { errorMessage, getAdminSettings, updateSettings } from '../../lib/api';
import type { StoreSettings } from '../../lib/types';
import {
  settingsToForm,
  validateSettingsForm,
  type SettingsFormValues,
} from '../../logic/admin.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';

export function AdminSettingsPage() {
  const { reload } = useSettings();
  const toast = useToast();

  const [saved, setSaved] = useState<StoreSettings | null>(null);
  const [values, setValues] = useState<SettingsFormValues | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useSeo({
    title: 'Panel · Ajustes',
    description: 'Configuración de la tienda, moneda, envíos e inventario de BenaVente.',
    path: '/admin/ajustes',
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    getAdminSettings()
      .then((response) => {
        if (!active) return;
        setSaved(response.settings);
        setValues(settingsToForm(response.settings));
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(errorMessage(err, 'No pudimos cargar los ajustes de la tienda.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const baseline = useMemo(() => (saved ? settingsToForm(saved) : null), [saved]);
  const dirty = Boolean(values && baseline && JSON.stringify(values) !== JSON.stringify(baseline));

  function update<K extends keyof SettingsFormValues>(key: K, value: SettingsFormValues[K]) {
    setValues((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values) return;
    setFormError(null);
    const result = validateSettingsForm(values);
    setErrors(result.errors);
    if (hasErrors(result.errors) || !result.payload) return;

    setSaving(true);
    try {
      const response = await updateSettings(result.payload);
      setSaved(response.settings);
      setValues(settingsToForm(response.settings));
      await reload();
      toast.success('Guardamos los ajustes. La tienda ya usa la nueva configuración.');
    } catch (err) {
      setFormError(errorMessage(err, 'No pudimos guardar los ajustes. Revisa los datos e inténtalo otra vez.'));
    } finally {
      setSaving(false);
    }
  }

  if (loading && !values) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Ajustes de la tienda"
          description="Configura la identidad, moneda, impuestos, envíos e inventario."
        />
        <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
          <LoadingBlock label="Cargando ajustes…" />
        </div>
      </div>
    );
  }

  if (loadError || !values) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Ajustes de la tienda"
          description="Configura la identidad, moneda, impuestos, envíos e inventario."
        />
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          <p className="flex items-start gap-2">
            <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
            {loadError}
          </p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Ajustes de la tienda"
        description="Estos valores alimentan la tienda pública, los pedidos, el POS y las alertas de inventario."
        actions={
          dirty ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950">
              <span aria-hidden="true" className="size-2 rounded-full bg-amber-500" />
              Cambios sin guardar
            </span>
          ) : null
        }
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
            {formError}
          </div>
        ) : null}

        <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold tracking-tight text-tinta">Tienda</h2>
          <p className="mt-1 text-sm text-tinta/60">
            Datos públicos que se muestran en la cabecera, el pie y las páginas de ayuda.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nombre de la tienda" htmlFor="settings-store-name" error={errors.storeName}>
              <Input
                id="settings-store-name"
                value={values.storeName}
                onChange={(event) => update('storeName', event.target.value)}
                invalid={Boolean(errors.storeName)}
                maxLength={80}
              />
            </Field>
            <Field label="Correo de atención" htmlFor="settings-store-email" error={errors.storeEmail}>
              <Input
                id="settings-store-email"
                type="email"
                value={values.storeEmail}
                onChange={(event) => update('storeEmail', event.target.value)}
                invalid={Boolean(errors.storeEmail)}
                maxLength={120}
                autoComplete="off"
              />
            </Field>
            <Field label="Teléfono público" htmlFor="settings-store-phone" error={errors.storePhone}>
              <Input
                id="settings-store-phone"
                value={values.storePhone}
                onChange={(event) => update('storePhone', event.target.value)}
                invalid={Boolean(errors.storePhone)}
                maxLength={40}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Usuario de Instagram"
              htmlFor="settings-instagram"
              error={errors.instagram}
              optional
            >
              <Input
                id="settings-instagram"
                value={values.instagram}
                onChange={(event) => update('instagram', event.target.value)}
                invalid={Boolean(errors.instagram)}
                placeholder="@benavente.pe"
                maxLength={80}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Dirección de recojo en tienda"
              htmlFor="settings-pickup-address"
              error={errors.pickupAddress}
              className="sm:col-span-2"
            >
              <Textarea
                id="settings-pickup-address"
                value={values.pickupAddress}
                onChange={(event) => update('pickupAddress', event.target.value)}
                invalid={Boolean(errors.pickupAddress)}
                rows={2}
                maxLength={200}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
            Moneda e impuestos
          </h2>
          <p className="mt-1 text-sm text-tinta/60">
            Los precios de los productos están en soles (PEN). La moneda base define cómo se
            registran los pedidos y las ventas; el tipo de cambio se usa para mostrar equivalencias
            y cobrar en dólares con MockPay.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Field
              label="Moneda base"
              htmlFor="settings-currency"
              error={errors.currency}
              hint="PEN = soles, USD = dólares."
            >
              <Select
                id="settings-currency"
                value={values.currency}
                onChange={(event) => update('currency', event.target.value)}
                invalid={Boolean(errors.currency)}
              >
                <option value="PEN">Soles (PEN)</option>
                <option value="USD">Dólares (USD)</option>
              </Select>
            </Field>
            <Field
              label="Tipo de cambio (S/ por US$)"
              htmlFor="settings-exchange-rate"
              error={errors.exchangeRate}
              hint="Hasta 4 decimales. Ej. 3.75."
            >
              <Input
                id="settings-exchange-rate"
                value={values.exchangeRate}
                onChange={(event) => update('exchangeRate', event.target.value)}
                inputMode="decimal"
                invalid={Boolean(errors.exchangeRate)}
              />
            </Field>
            <Field
              label="IGV (%)"
              htmlFor="settings-tax-rate"
              error={errors.taxRate}
              hint="Impuesto incluido en el precio de venta."
            >
              <Input
                id="settings-tax-rate"
                value={values.taxRate}
                onChange={(event) => update('taxRate', event.target.value)}
                inputMode="decimal"
                invalid={Boolean(errors.taxRate)}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold tracking-tight text-tinta">Envíos</h2>
          <p className="mt-1 text-sm text-tinta/60">
            Montos en soles para entregas a domicilio. El recojo en tienda siempre es gratis.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Costo de envío (S/)"
              htmlFor="settings-shipping-cost"
              error={errors.shippingCost}
            >
              <Input
                id="settings-shipping-cost"
                value={values.shippingCost}
                onChange={(event) => update('shippingCost', event.target.value)}
                inputMode="decimal"
                invalid={Boolean(errors.shippingCost)}
              />
            </Field>
            <Field
              label="Envío gratis desde (S/)"
              htmlFor="settings-free-shipping"
              error={errors.freeShippingThreshold}
              hint="0 = envío gratis siempre."
            >
              <Input
                id="settings-free-shipping"
                value={values.freeShippingThreshold}
                onChange={(event) => update('freeShippingThreshold', event.target.value)}
                inputMode="decimal"
                invalid={Boolean(errors.freeShippingThreshold)}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold tracking-tight text-tinta">Inventario</h2>
          <p className="mt-1 text-sm text-tinta/60">
            Valor por defecto para nuevas variantes y para las alertas de stock bajo.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Umbral de stock bajo"
              htmlFor="settings-low-stock"
              error={errors.lowStockThreshold}
              hint="Entero entre 0 y 9 999. Cada variante puede tener su propio mínimo."
            >
              <Input
                id="settings-low-stock"
                value={values.lowStockThreshold}
                onChange={(event) => update('lowStockThreshold', event.target.value)}
                inputMode="numeric"
                invalid={Boolean(errors.lowStockThreshold)}
              />
            </Field>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-2 rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-tinta/55">
            Los cambios se aplican de inmediato en la tienda y el panel.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="ghost"
              onClick={() => {
                if (!baseline) return;
                setValues(baseline);
                setErrors({});
                setFormError(null);
              }}
              disabled={!dirty || saving}
            >
              Descartar cambios
            </Button>
            <Button type="submit" loading={saving} disabled={!dirty}>
              <Icon name="check" size={17} />
              Guardar ajustes
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
