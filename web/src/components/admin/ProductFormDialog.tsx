import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { createProduct, errorMessage, updateProduct } from '../../lib/api';
import type { Category, CreateVariantPayload, Product, UpdateProductPayload } from '../../lib/types';
import {
  PRODUCT_UNIT_OPTIONS,
  emptyProductForm,
  emptyVariantForm,
  productToForm,
  validateProductForm,
  validateVariantForm,
  type ProductFormValues,
  type VariantFormValues,
} from '../../logic/admin.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input, Select, Textarea } from '../ui/Field';

interface ProductFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Producto a editar; si es null se crea uno nuevo con su primera variante. */
  product?: Product | null;
  categories: Category[];
  defaultTaxRate: number;
  defaultMinStock: number;
  onSaved: (product: Product, mode: 'create' | 'edit') => void;
}

export function ProductFormDialog({
  open,
  onClose,
  product = null,
  categories,
  defaultTaxRate,
  defaultMinStock,
  onSaved,
}: ProductFormDialogProps) {
  const toast = useToast();
  const editing = Boolean(product);

  const [values, setValues] = useState<ProductFormValues>(() =>
    emptyProductForm(String(defaultTaxRate), String(defaultMinStock)),
  );
  const [variant, setVariant] = useState<VariantFormValues>(() =>
    emptyVariantForm(String(defaultMinStock)),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [variantErrors, setVariantErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      product
        ? productToForm(product)
        : emptyProductForm(String(defaultTaxRate), String(defaultMinStock)),
    );
    setVariant(emptyVariantForm(String(defaultMinStock)));
    setErrors({});
    setVariantErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, product, defaultTaxRate, defaultMinStock]);

  function clearError(setter: typeof setErrors, key: string) {
    setter((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function update<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    clearError(setErrors, key);
  }

  function updateVariant<K extends keyof VariantFormValues>(key: K, value: VariantFormValues[K]) {
    setVariant((current) => ({ ...current, [key]: value }));
    clearError(setVariantErrors, key);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const productResult = validateProductForm(values);
    const variantResult = editing ? null : validateVariantForm(variant, { includeStock: true });
    const nextVariantErrors = variantResult?.errors ?? {};

    setErrors(productResult.errors);
    setVariantErrors(nextVariantErrors);
    if (
      hasErrors(productResult.errors) ||
      hasErrors(nextVariantErrors) ||
      !productResult.payload ||
      (!editing && !variantResult?.payload)
    ) {
      return;
    }

    setSaving(true);
    try {
      if (editing && product) {
        const payload = productResult.payload;
        const updatePayload: UpdateProductPayload = {
          ...payload,
          description: payload.description ?? null,
          compareAtPrice: payload.compareAtPrice ?? null,
          imageUrl: payload.imageUrl ?? null,
          cost: payload.cost ?? null,
        };
        const saved = await updateProduct(product.id, updatePayload);
        toast.success('Guardamos los cambios del producto.');
        onSaved(saved, 'edit');
      } else {
        if (!variantResult?.payload) return;
        const saved = await createProduct({
          ...productResult.payload,
          variants: [variantResult.payload as CreateVariantPayload],
        });
        toast.success(`Creamos "${saved.name}" con su primera variante.`);
        onSaved(saved, 'create');
      }
      onClose();
    } catch (err) {
      setFormError(
        errorMessage(
          err,
          editing
            ? 'No pudimos guardar el producto. Revisa los datos e inténtalo otra vez.'
            : 'No pudimos crear el producto. Revisa los datos e inténtalo otra vez.',
        ),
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
      title={editing ? 'Editar producto' : 'Nuevo producto'}
      description={
        editing
          ? 'Actualiza los datos generales del producto. El stock se gestiona por variante en inventario.'
          : 'Completa los datos del producto y su primera variante; podrás añadir más después.'
      }
      size="lg"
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
          <Field label="Nombre" htmlFor="product-name" error={errors.name} className="sm:col-span-2">
            <Input
              id="product-name"
              value={values.name}
              onChange={(event) => update('name', event.target.value)}
              placeholder="Ej. Casaca Cortaviento Lima"
              invalid={Boolean(errors.name)}
              maxLength={160}
              data-autofocus
            />
          </Field>

          <Field label="SKU" htmlFor="product-sku" error={errors.sku} hint="Código único en mayúsculas.">
            <Input
              id="product-sku"
              value={values.sku}
              onChange={(event) => update('sku', event.target.value.toUpperCase())}
              placeholder="Ej. CAS-010"
              invalid={Boolean(errors.sku)}
              maxLength={50}
              autoComplete="off"
            />
          </Field>

          <Field label="Categoría" htmlFor="product-category" error={errors.categoryId}>
            <Select
              id="product-category"
              value={values.categoryId}
              onChange={(event) => update('categoryId', event.target.value)}
              invalid={Boolean(errors.categoryId)}
            >
              <option value="">Elige una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? '' : ' (inactiva)'}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Descripción"
            htmlFor="product-description"
            error={errors.description}
            optional
            className="sm:col-span-2"
          >
            <Textarea
              id="product-description"
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
              invalid={Boolean(errors.description)}
              rows={3}
              maxLength={1200}
              placeholder="Materiales, calce y cuidados…"
            />
          </Field>

          <Field label="Precio de venta (S/)" htmlFor="product-price" error={errors.price}>
            <Input
              id="product-price"
              value={values.price}
              onChange={(event) => update('price', event.target.value)}
              inputMode="decimal"
              placeholder="79.90"
              invalid={Boolean(errors.price)}
            />
          </Field>

          <Field
            label="Precio de referencia (S/)"
            htmlFor="product-compare-at"
            error={errors.compareAtPrice}
            optional
            hint="Se muestra tachado si es mayor al precio."
          >
            <Input
              id="product-compare-at"
              value={values.compareAtPrice}
              onChange={(event) => update('compareAtPrice', event.target.value)}
              inputMode="decimal"
              placeholder="99.90"
              invalid={Boolean(errors.compareAtPrice)}
            />
          </Field>

          <Field label="Costo (S/)" htmlFor="product-cost" error={errors.cost} optional>
            <Input
              id="product-cost"
              value={values.cost}
              onChange={(event) => update('cost', event.target.value)}
              inputMode="decimal"
              placeholder="32.00"
              invalid={Boolean(errors.cost)}
            />
          </Field>

          <Field label="IGV (%)" htmlFor="product-tax" error={errors.taxRate} hint="Impuesto incluido en el precio.">
            <Input
              id="product-tax"
              value={values.taxRate}
              onChange={(event) => update('taxRate', event.target.value)}
              inputMode="decimal"
              placeholder="18"
              invalid={Boolean(errors.taxRate)}
            />
          </Field>

          <Field label="Stock mínimo" htmlFor="product-min-stock" error={errors.minStock}>
            <Input
              id="product-min-stock"
              value={values.minStock}
              onChange={(event) => update('minStock', event.target.value)}
              inputMode="numeric"
              placeholder="3"
              invalid={Boolean(errors.minStock)}
            />
          </Field>

          <Field label="Unidad" htmlFor="product-unit" error={errors.unit}>
            <Select
              id="product-unit"
              value={values.unit}
              onChange={(event) => update('unit', event.target.value)}
            >
              {PRODUCT_UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Imagen principal"
            htmlFor="product-image"
            error={errors.imageUrl}
            optional
            hint="Ruta local (/images/products/...) o URL https://."
            className="sm:col-span-2"
          >
            <Input
              id="product-image"
              value={values.imageUrl}
              onChange={(event) => update('imageUrl', event.target.value)}
              placeholder="/images/products/casaca-lima.webp"
              invalid={Boolean(errors.imageUrl)}
              maxLength={500}
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              checked={values.featured}
              onChange={(event) => update('featured', event.target.checked)}
              className="size-4 accent-cobalto"
            />
            Destacado en portada
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
              className="size-4 accent-cobalto"
            />
            Producto activo (visible en la tienda)
          </label>
        </div>

        {!editing ? (
          <fieldset className="rounded-2xl border border-tinta/10 bg-[#fffdf8] p-4">
            <legend className="px-1 font-display text-base font-bold text-tinta">
              Primera variante
            </legend>
            <p className="mb-3 text-xs text-tinta/60">
              Cada producto necesita al menos una variante con talla y color.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Talla" htmlFor="variant-size" error={variantErrors.size}>
                <Input
                  id="variant-size"
                  value={variant.size}
                  onChange={(event) => updateVariant('size', event.target.value)}
                  placeholder="Ej. M, 32, Única"
                  invalid={Boolean(variantErrors.size)}
                  maxLength={30}
                />
              </Field>
              <Field label="Color" htmlFor="variant-color" error={variantErrors.color}>
                <Input
                  id="variant-color"
                  value={variant.color}
                  onChange={(event) => updateVariant('color', event.target.value)}
                  placeholder="Ej. Cobalto"
                  invalid={Boolean(variantErrors.color)}
                  maxLength={40}
                />
              </Field>
              <Field
                label="Color hexadecimal"
                htmlFor="variant-color-hex"
                error={variantErrors.colorHex}
                optional
              >
                <Input
                  id="variant-color-hex"
                  value={variant.colorHex}
                  onChange={(event) => updateVariant('colorHex', event.target.value)}
                  placeholder="#1D4ED8"
                  invalid={Boolean(variantErrors.colorHex)}
                  maxLength={7}
                />
              </Field>
              <Field
                label="SKU de variante"
                htmlFor="variant-sku"
                error={variantErrors.sku}
                optional
                hint="Si lo dejas vacío se genera con el SKU del producto."
              >
                <Input
                  id="variant-sku"
                  value={variant.sku}
                  onChange={(event) => updateVariant('sku', event.target.value.toUpperCase())}
                  placeholder="CAS-010-CO-M"
                  invalid={Boolean(variantErrors.sku)}
                  maxLength={60}
                />
              </Field>
              <Field label="Stock inicial" htmlFor="variant-stock" error={variantErrors.stock}>
                <Input
                  id="variant-stock"
                  value={variant.stock}
                  onChange={(event) => updateVariant('stock', event.target.value)}
                  inputMode="numeric"
                  invalid={Boolean(variantErrors.stock)}
                />
              </Field>
              <Field label="Stock mínimo de la variante" htmlFor="variant-min-stock" error={variantErrors.minStock}>
                <Input
                  id="variant-min-stock"
                  value={variant.minStock}
                  onChange={(event) => updateVariant('minStock', event.target.value)}
                  inputMode="numeric"
                  invalid={Boolean(variantErrors.minStock)}
                />
              </Field>
            </div>
          </fieldset>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-tinta/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear producto'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
