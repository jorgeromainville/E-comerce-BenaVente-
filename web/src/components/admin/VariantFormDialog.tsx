import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import {
  addProductVariant,
  errorMessage,
  updateProductVariant,
} from '../../lib/api';
import type {
  CreateVariantPayload,
  Product,
  ProductVariant,
  UpdateVariantPayload,
} from '../../lib/types';
import {
  emptyVariantForm,
  validateVariantForm,
  type VariantFormValues,
} from '../../logic/admin.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input } from '../ui/Field';

interface VariantFormDialogProps {
  open: boolean;
  onClose: () => void;
  productId: string;
  /** Variante a editar; null para crear una nueva. */
  variant?: ProductVariant | null;
  defaultMinStock: number;
  onSaved: (product: Product) => void;
}

export function VariantFormDialog({
  open,
  onClose,
  productId,
  variant = null,
  defaultMinStock,
  onSaved,
}: VariantFormDialogProps) {
  const toast = useToast();
  const editing = Boolean(variant);

  const [values, setValues] = useState<VariantFormValues>(() =>
    emptyVariantForm(String(defaultMinStock)),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (variant) {
      setValues({
        size: variant.size,
        color: variant.color,
        colorHex: variant.colorHex ?? '',
        sku: variant.sku,
        stock: String(variant.stock),
        minStock: String(variant.minStock),
        isActive: variant.isActive,
      });
    } else {
      setValues(emptyVariantForm(String(defaultMinStock)));
    }
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, variant, defaultMinStock]);

  function update<K extends keyof VariantFormValues>(key: K, value: VariantFormValues[K]) {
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
    const result = validateVariantForm(values, { includeStock: !editing });
    setErrors(result.errors);
    if (hasErrors(result.errors) || !result.payload) return;

    setSaving(true);
    try {
      let saved: Product;
      if (editing && variant) {
        saved = await updateProductVariant(
          productId,
          variant.id,
          result.payload as UpdateVariantPayload,
        );
        toast.success('Actualizamos la variante.');
      } else {
        saved = await addProductVariant(productId, result.payload as CreateVariantPayload);
        toast.success('Agregamos la nueva variante al producto.');
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      setFormError(
        errorMessage(err, 'No pudimos guardar la variante. Revisa los datos e inténtalo otra vez.'),
      );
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
      title={editing ? 'Editar variante' : 'Nueva variante'}
      description={
        editing
          ? 'Ajusta talla, color, SKU o stock mínimo. El stock solo cambia con movimientos de inventario.'
          : 'Agrega una combinación de talla y color con su stock inicial.'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Talla" htmlFor="variant-dialog-size" error={errors.size}>
            <Input
              id="variant-dialog-size"
              value={values.size}
              onChange={(event) => update('size', event.target.value)}
              placeholder="Ej. M, 32, Única"
              invalid={Boolean(errors.size)}
              maxLength={30}
              data-autofocus
            />
          </Field>
          <Field label="Color" htmlFor="variant-dialog-color" error={errors.color}>
            <Input
              id="variant-dialog-color"
              value={values.color}
              onChange={(event) => update('color', event.target.value)}
              placeholder="Ej. Cobalto"
              invalid={Boolean(errors.color)}
              maxLength={40}
            />
          </Field>
          <Field
            label="Color hexadecimal"
            htmlFor="variant-dialog-hex"
            error={errors.colorHex}
            optional
          >
            <Input
              id="variant-dialog-hex"
              value={values.colorHex}
              onChange={(event) => update('colorHex', event.target.value)}
              placeholder="#1D4ED8"
              invalid={Boolean(errors.colorHex)}
              maxLength={7}
            />
          </Field>
          <Field
            label="SKU de la variante"
            htmlFor="variant-dialog-sku"
            error={errors.sku}
            optional
          >
            <Input
              id="variant-dialog-sku"
              value={values.sku}
              onChange={(event) => update('sku', event.target.value.toUpperCase())}
              placeholder="POL-002-CO-M"
              invalid={Boolean(errors.sku)}
              maxLength={60}
              autoComplete="off"
            />
          </Field>
          {!editing ? (
            <Field label="Stock inicial" htmlFor="variant-dialog-stock" error={errors.stock}>
              <Input
                id="variant-dialog-stock"
                value={values.stock}
                onChange={(event) => update('stock', event.target.value)}
                inputMode="numeric"
                invalid={Boolean(errors.stock)}
              />
            </Field>
          ) : (
            <Field
              label="Stock actual"
              htmlFor="variant-dialog-stock-readonly"
              hint="Para sumar o restar stock usa un ajuste de inventario."
            >
              <Input
                id="variant-dialog-stock-readonly"
                value={`${variant?.stock ?? 0} u. (${variant?.reservedStock ?? 0} reservadas)`}
                disabled
                readOnly
              />
            </Field>
          )}
          <Field label="Stock mínimo" htmlFor="variant-dialog-min-stock" error={errors.minStock}>
            <Input
              id="variant-dialog-min-stock"
              value={values.minStock}
              onChange={(event) => update('minStock', event.target.value)}
              inputMode="numeric"
              invalid={Boolean(errors.minStock)}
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
            Variante activa (disponible para la venta)
          </label>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-tinta/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {editing ? 'Guardar cambios' : 'Agregar variante'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
