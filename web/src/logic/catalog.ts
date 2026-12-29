export const PRODUCT_SORTS = ['newest', 'name_asc', 'price_asc', 'price_desc'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const CATALOG_PAGE_SIZE = 9;

export interface CatalogFilters {
  search: string;
  category: string;
  size: string;
  minPrice: string;
  maxPrice: string;
  sort: ProductSort;
  page: number;
}

export const DEFAULT_CATALOG_FILTERS: CatalogFilters = {
  search: '',
  category: '',
  size: '',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
  page: 1,
};

export const CATALOG_SORT_OPTIONS: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: 'newest', label: 'Novedades' },
  { value: 'name_asc', label: 'Nombre: A–Z' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' },
];

export const CATALOG_SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', '28', '30', '32', '34', '36'] as const;

function normalizePrice(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return '';
  return trimmed;
}

export function parseCatalogFilters(input: URLSearchParams | string): CatalogFilters {
  const params = typeof input === 'string' ? new URLSearchParams(input) : input;
  const sortParam = params.get('sort');
  const sort = PRODUCT_SORTS.includes(sortParam as ProductSort)
    ? (sortParam as ProductSort)
    : DEFAULT_CATALOG_FILTERS.sort;

  const pageRaw = Number(params.get('page') ?? '1');
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;

  return {
    search: (params.get('search') ?? '').trim().slice(0, 160),
    category: (params.get('category') ?? '').trim().toLowerCase(),
    size: (params.get('size') ?? '').trim().toUpperCase(),
    minPrice: normalizePrice(params.get('minPrice')),
    maxPrice: normalizePrice(params.get('maxPrice')),
    sort,
    page,
  };
}

/** Valida el rango de precios en soles. Devuelve un mensaje o null si es válido. */
export function validatePriceRange(minPrice: string, maxPrice: string): string | null {
  const min = minPrice.trim();
  const max = maxPrice.trim();
  if (min && (!/^\d+(\.\d{1,2})?$/.test(min) || Number(min) < 0)) {
    return 'El precio mínimo debe ser un número mayor o igual a 0.';
  }
  if (max && (!/^\d+(\.\d{1,2})?$/.test(max) || Number(max) < 0)) {
    return 'El precio máximo debe ser un número mayor o igual a 0.';
  }
  if (min && max && Number(min) > Number(max)) {
    return 'El precio mínimo no puede ser mayor que el máximo.';
  }
  return null;
}

/** Query string para GET /products (precios en soles). */
export function buildCatalogApiQuery(
  filters: CatalogFilters,
  limit: number = CATALOG_PAGE_SIZE,
): URLSearchParams {
  const query = new URLSearchParams();
  if (filters.search) query.set('search', filters.search);
  if (filters.category) query.set('categorySlug', filters.category);
  if (filters.size) query.set('size', filters.size);
  if (filters.minPrice) query.set('minPrice', filters.minPrice);
  if (filters.maxPrice) query.set('maxPrice', filters.maxPrice);
  if (filters.sort && filters.sort !== 'newest') query.set('sort', filters.sort);
  query.set('page', String(Math.max(1, filters.page)));
  query.set('limit', String(limit));
  return query;
}

/** Query string para la URL de la app (/tienda); omite valores por defecto. */
export function buildCatalogSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.category) params.set('category', filters.category);
  if (filters.size) params.set('size', filters.size);
  if (filters.minPrice) params.set('minPrice', filters.minPrice);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function countActiveCatalogFilters(filters: CatalogFilters): number {
  let count = 0;
  if (filters.search) count += 1;
  if (filters.category) count += 1;
  if (filters.size) count += 1;
  if (filters.minPrice || filters.maxPrice) count += 1;
  return count;
}

export function hasActiveCatalogFilters(filters: CatalogFilters): boolean {
  return countActiveCatalogFilters(filters) > 0;
}

export type PageToken = number | 'ellipsis';

/**
 * Lista compacta de páginas con elipsis para la paginación:
 * siempre incluye primera, última, actual y vecinas.
 */
export function buildPageList(current: number, total: number): PageToken[] {
  if (total <= 0) return [];
  if (total === 1) return [1];
  const safeCurrent = Math.min(Math.max(1, Math.trunc(current)), total);
  const pages = new Set<number>([
    1,
    total,
    safeCurrent,
    safeCurrent - 1,
    safeCurrent + 1,
  ]);
  if (safeCurrent <= 3) {
    [2, 3].forEach((page) => pages.add(page));
  }
  if (safeCurrent >= total - 2) {
    [total - 1, total - 2].forEach((page) => pages.add(page));
  }
  const sorted = Array.from(pages)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result: PageToken[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous !== 0 && page - previous > 1) result.push('ellipsis');
    result.push(page);
    previous = page;
  }
  return result;
}

export function formatPriceFilterSummary(minPrice: string, maxPrice: string): string {
  if (minPrice && maxPrice) return `S/ ${minPrice} – S/ ${maxPrice}`;
  if (minPrice) return `Desde S/ ${minPrice}`;
  if (maxPrice) return `Hasta S/ ${maxPrice}`;
  return '';
}
