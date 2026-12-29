import {
  availableStock,
  findVariant,
  isColorAvailable,
  isSizeAvailable,
  uniqueColors,
  uniqueSizes,
  type VariantSelection,
} from '../../logic/variants.ts';
import type { ProductVariant } from '../../lib/types';

interface VariantPickerProps {
  variants: ProductVariant[];
  selection: VariantSelection | null;
  onColorChange: (color: string) => void;
  onSizeChange: (size: string) => void;
}

export function VariantPicker({
  variants,
  selection,
  onColorChange,
  onSizeChange,
}: VariantPickerProps) {
  const active = variants.filter((variant) => variant.isActive !== false);
  const colors = uniqueColors(active);
  const sizes = uniqueSizes(active);
  const selectedColor = selection?.color ?? '';
  const selectedSize = selection?.size ?? '';
  const selectedVariant = selection ? findVariant(active, selectedColor, selectedSize) : undefined;
  const selectedStock = availableStock(selectedVariant);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-bold text-tinta">
            Color: <span className="font-medium text-tinta/75">{selectedColor || 'Elige uno'}</span>
          </span>
          <span className="text-xs text-tinta/55">
            {colors.length} {colors.length === 1 ? 'opción' : 'opciones'}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Color">
          {colors.map((color) => {
            const available = isColorAvailable(active, color.name);
            const selected = selectedColor === color.name;
            return (
              <button
                key={color.name}
                type="button"
                onClick={() => onColorChange(color.name)}
                disabled={!available}
                aria-pressed={selected}
                aria-label={`Color ${color.name}${available ? '' : ' (agotado)'}`}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-[border-color,background-color,opacity] ${
                  selected
                    ? 'border-tinta bg-tinta text-hueso'
                    : 'border-tinta/20 bg-[#fffdf8] text-tinta hover:border-tinta'
                } ${!available ? 'cursor-not-allowed opacity-40 line-through' : ''}`}
              >
                <span
                  className={`size-4 rounded-full border ${selected ? 'border-hueso/60' : 'border-tinta/20'}`}
                  style={{ backgroundColor: color.hex ?? '#d8c7b2' }}
                  aria-hidden="true"
                />
                {color.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-bold text-tinta">
            Talla: <span className="font-medium text-tinta/75">{selectedSize || 'Elige una'}</span>
          </span>
          {selectedSize && selectedStock <= 0 ? (
            <span className="text-xs font-semibold text-red-700">Agotado en esta combinación</span>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Talla">
          {sizes.map((size) => {
            const available = selectedColor ? isSizeAvailable(active, selectedColor, size) : false;
            const selected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onSizeChange(size)}
                disabled={!available}
                aria-pressed={selected}
                aria-label={`Talla ${size}${available ? '' : ' (agotado)'}`}
                className={`inline-flex min-h-11 min-w-12 items-center justify-center rounded-xl border px-3.5 text-sm font-semibold transition-[border-color,background-color,opacity] ${
                  selected
                    ? 'border-tinta bg-tinta text-hueso'
                    : 'border-tinta/20 bg-[#fffdf8] text-tinta hover:border-tinta'
                } ${
                  !available
                    ? 'cursor-not-allowed border-dashed border-tinta/15 text-tinta/35 line-through'
                    : ''
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
