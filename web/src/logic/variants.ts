export interface VariantLike {
  id: string;
  size: string;
  color: string;
  colorHex?: string | null;
  stock: number;
  reservedStock?: number | null;
}

export interface ColorOption {
  name: string;
  hex: string | null;
}

export interface VariantSelection {
  color: string;
  size: string;
}

export const LOW_STOCK_THRESHOLD = 3;

/** Unidades realmente vendibles de una variante. */
export function availableStock(variant: Pick<VariantLike, 'stock' | 'reservedStock'> | null | undefined): number {
  if (!variant) return 0;
  return Math.max((variant.stock ?? 0) - (variant.reservedStock ?? 0), 0);
}

export function totalAvailableStock(variants: VariantLike[]): number {
  return variants.reduce((sum, variant) => sum + availableStock(variant), 0);
}

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export function compareSizes(a: string, b: string): number {
  const aNum = /^\d+(\.\d+)?$/.test(a.trim());
  const bNum = /^\d+(\.\d+)?$/.test(b.trim());
  if (aNum && bNum) return Number(a) - Number(b);
  if (aNum) return 1;
  if (bNum) return -1;
  const aIndex = LETTER_SIZES.indexOf(a.trim().toUpperCase());
  const bIndex = LETTER_SIZES.indexOf(b.trim().toUpperCase());
  if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
  if (aIndex !== -1) return -1;
  if (bIndex !== -1) return 1;
  return a.localeCompare(b, 'es');
}

/** Colores únicos en el orden en que aparecen, conservando su hex. */
export function uniqueColors(variants: VariantLike[]): ColorOption[] {
  const seen = new Map<string, string | null>();
  for (const variant of variants) {
    if (!seen.has(variant.color)) {
      seen.set(variant.color, variant.colorHex ?? null);
    }
  }
  return Array.from(seen.entries()).map(([name, hex]) => ({ name, hex }));
}

/** Tallas únicas ordenadas de menor a mayor (letras o números). */
export function uniqueSizes(variants: VariantLike[]): string[] {
  const sizes = Array.from(new Set(variants.map((variant) => variant.size)));
  return sizes.sort(compareSizes);
}

export function findVariant<T extends VariantLike>(
  variants: T[],
  color: string,
  size: string,
): T | undefined {
  return variants.find((variant) => variant.color === color && variant.size === size);
}

/** ¿El color tiene al menos una talla con stock? */
export function isColorAvailable(variants: VariantLike[], color: string): boolean {
  return variants.some((variant) => variant.color === color && availableStock(variant) > 0);
}

/** ¿La combinación color + talla existe y tiene stock? */
export function isSizeAvailable(variants: VariantLike[], color: string, size: string): boolean {
  return availableStock(findVariant(variants, color, size)) > 0;
}

/** Primera talla con stock para un color, respetando el orden de tallas. */
export function firstAvailableSize(variants: VariantLike[], color: string): string | null {
  for (const size of uniqueSizes(variants)) {
    if (isSizeAvailable(variants, color, size)) return size;
  }
  return null;
}

/**
 * Selección inicial: primera combinación con stock (color y talla ordenados);
 * si todo está agotado, la primera variante existente.
 */
export function getInitialSelection(variants: VariantLike[]): VariantSelection | null {
  if (variants.length === 0) return null;
  const colors = uniqueColors(variants);
  const sizes = uniqueSizes(variants);
  for (const color of colors) {
    for (const size of sizes) {
      if (isSizeAvailable(variants, color.name, size)) {
        return { color: color.name, size };
      }
    }
  }
  return { color: variants[0].color, size: variants[0].size };
}

/**
 * Cambia de color manteniendo la talla si sigue disponible; si no,
 * elige la primera talla disponible del nuevo color.
 */
export function selectColor(
  variants: VariantLike[],
  current: VariantSelection | null,
  nextColor: string,
): VariantSelection | null {
  if (!current) {
    const initial = getInitialSelection(variants);
    return initial;
  }
  if (current.color === nextColor) return current;
  if (isSizeAvailable(variants, nextColor, current.size)) {
    return { color: nextColor, size: current.size };
  }
  const fallbackSize = firstAvailableSize(variants, nextColor) ?? current.size;
  return { color: nextColor, size: fallbackSize };
}

/** Etiqueta de disponibilidad para mostrar en la ficha. */
export function stockState(units: number, lowThreshold = LOW_STOCK_THRESHOLD): 'out' | 'low' | 'in' {
  if (units <= 0) return 'out';
  if (units <= lowThreshold) return 'low';
  return 'in';
}
