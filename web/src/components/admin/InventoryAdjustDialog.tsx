import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { adjustInventory, errorMessage } from '../../lib/api';
import type { Product } from '../../lib/types';
import {
  ADJUSTMENT_TYPE_OPTIONS,
  validateInventoryAdjustment,
  type AdjustableMovementType,
} from '../../logic/admin.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input, Select, Textarea } from '../ui/Field';

interface InventoryAdjustDialogProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  initialProductId?: string;
  initialVariantId?: string;
  onAdjusted: () => void;
}

function makeIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `adjust-${cryptoApi.randomUUID()}`;
  }
  return `adjust-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function InventoryAdjustDialog({
  open,
  onClose,
  products,
  initialProductId = '',
  initialVariantId = '',
  onAdjusted,
}: InventoryAdjustDialogProps) {
  const toast = useToast();

  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [type, setType] = useState<AdjustableMovementType>('PURCHASE');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [note, setNote] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProductId(initialProductId);
    setVariantId(initialVariantId);
    setType('PURCHASE');
    setQuantity('');
    setUnitCost('');
    setNote('');
    setErrors({});
    setFormError(null);
    setSaving(false);
    setIdempotencyKey(makeIdempotencyKey());
  }, [open, initialProductId, initialVariantId]);

  const product = useMemo(
    () => products.find((item) => item.id === productId) ?? null,
    [products, productId],
  );
  const variant = useMemo(
    () => product?.variants.find((item) => item.id === variantId) ?? null,
    [product, variantId],
  );

  const selectedOption = ADJUSTMENT_TYPE_OPTIONS.find((option) => option.value === type);

  function clearError(key: string) {
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  const parsedQuantity = Number(quantity.trim().replace(',', '.'));
  const previewStock =
    variant && Number.isInteger(parsedQuantity) && quantity.trim() !== ''
      ? variant.stock + parsedQuantity
      : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {};
    if (!productId) nextErrors.variantId = 'Elige el producto a ajustar.';
    else if (!variantId || !variant) nextErrors.variantId = 'Elige la variante del producto.';

    const result = validateInventoryAdjustment({ type, quantity, unitCost });
    Object.assign(nextErrors, result.errors);

    if (
      !nextErrors.quantity &&
      variant &&
      typeof result.quantity === 'number' &&
      variant.stock + result.quantity < 0
    ) {
      nextErrors.quantity = `El ajuste dejaría el stock en negativo (disponible: ${variant.stock} u.).`;
    }

    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSaving(true);
    try {
      const response = await adjustInventory(productId, {
        variantId,
        type,
        quantity: result.quantity as number,
        ...(result.unitCost !== undefined ? { unitCost: result.unitCost } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        idempotencyKey,
      });
      const movement = response.movement;
      toast.success(
        `Stock actualizado: ${movement.stockBefore} → ${movement.stockAfter} u. (${movement.variant?.color ?? ''} ${movement.variant?.size ?? ''}).`.replace('  ', ' '),
      );
      onAdjusted();
      onClose();
    } catch (err) {
      setFormError(errorMessage(err, 'No pudimos registrar el ajuste. Inténtalo otra vez.'));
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
      title="Ajustar inventario"
      description="Registra compras a proveedor, devoluciones o correcciones de stock. Cada movimiento queda en el kárdex."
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
          <Field label="Producto" htmlFor="adjust-product" error={!variantId ? errors.variantId : undefined} className="sm:col-span-2">
            <Select
              id="adjust-product"
              value={productId}
              onChange={(event) => {
                setProductId(event.target.value);
                setVariantId('');
                clearError('variantId');
              }}
              invalid={Boolean(errors.variantId)}
            >
              <option value="">Elige un producto</option>
              {products.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.sku}){item.isActive ? '' : ' · inactivo'}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Variante" htmlFor="adjust-variant" error={variantId ? errors.variantId : undefined} className="sm:col-span-2">
            <Select
              id="adjust-variant"
              value={variantId}
              onChange={(event) => {
                setVariantId(event.target.value);
                clearError('variantId');
              }}
              disabled={!product}
              invalid={!productId ? Boolean(errors.variantId) : Boolean(variantId && errors.variantId)}
            >
              <option value="">
                {product ? (product.variants.length ? 'Elige una variante' : 'Este producto no tiene variantes') : 'Primero elige un producto'}
              </option>
              {(product?.variants ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.color} · {item.size} — {item.stock} u. ({item.sku}){item.isActive ? '' : ' · inactiva'}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Tipo de movimiento"
            htmlFor="adjust-type"
            error={errors.type}
            hint={selectedOption?.hint}
            className="sm:col-span-2"
          >
            <Select
              id="adjust-type"
              value={type}
              onChange={(event) => {
                setType(event.target.value as AdjustableMovementType);
                clearError('type');
              }}
              invalid={Boolean(errors.type)}
            >
              {ADJUSTMENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label={type === 'ADJUSTMENT' ? 'Cantidad (positiva o negativa)' : 'Cantidad'}
            htmlFor="adjust-quantity"
            error={errors.quantity}
            hint={
              type === 'ADJUSTMENT'
                ? 'Ej. 6 para sumar o -2 para restar.'
                : 'Solo unidades enteras mayores a cero.'
            }
          >
            <Input
              id="adjust-quantity"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                clearError('quantity');
              }}
              inputMode={type === 'ADJUSTMENT' ? 'text' : 'numeric'}
              placeholder={type === 'ADJUSTMENT' ? 'Ej. -2' : 'Ej. 12'}
              invalid={Boolean(errors.quantity)}
            />
          </Field>

          <Field
            label="Costo unitario (S/)"
            htmlFor="adjust-unit-cost"
            error={errors.unitCost}
            optional
            hint="Útil para compras a proveedor."
          >
            <Input
              id="adjust-unit-cost"
              value={unitCost}
              onChange={(event) => {
                setUnitCost(event.target.value);
                clearError('unitCost');
              }}
              inputMode="decimal"
              placeholder="Ej. 32.50"
              invalid={Boolean(errors.unitCost)}
            />
          </Field>

          <Field label="Nota" htmlFor="adjust-note" optional className="sm:col-span-2">
            <Textarea
              id="adjust-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ej. Compra a proveedor textil, factura 001-245."
              rows={2}
              maxLength={300}
            />
          </Field>
        </div>

        {variant ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-tinta/10 bg-[#fffdf8] px-4 py-3 text-sm">
            <span className="text-tinta/70">
              Stock actual de <strong className="text-tinta">{variant.color} · {variant.size}</strong>:{' '}
              <strong className="tabular-nums text-tinta">{variant.stock} u.</strong>
              {variant.reservedStock > 0 ? (
                <span className="text-xs text-tinta/55"> ({variant.reservedStock} reservadas)</span>
              ) : null}
            </span>
            {previewStock !== null ? (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  previewStock < 0
                    ? 'bg-red-100 text-red-800'
                    : 'bg-cobalto/10 text-cobalto-dark'
                }`}
              >
                Quedará en {previewStock} u.
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-tinta/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Registrar ajuste
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
