import { useEffect, useState, type FormEvent } from 'react';
import {
  CATALOG_SIZE_OPTIONS,
  validatePriceRange,
  type CatalogFilters,
} from '../../logic/catalog.ts';
import type { Category } from '../../lib/types';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Field';
import { Icon } from '../ui/Icon';

interface CatalogFilterPanelProps {
  filters: CatalogFilters;
  categories: Category[];
  onPatch: (patch: Partial<CatalogFilters>) => void;
  onClear: () => void;
  idPrefix: string;
}

export function CatalogFilterPanel({
  filters,
  categories,
  onPatch,
  onClear,
  idPrefix,
}: CatalogFilterPanelProps) {
  const [minPrice, setMinPrice] = useState(filters.minPrice);
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice);
  const [priceError, setPriceError] = useState<string | null>(null);

  useEffect(() => {
    setMinPrice(filters.minPrice);
    setMaxPrice(filters.maxPrice);
    setPriceError(null);
  }, [filters.minPrice, filters.maxPrice]);

  function handlePriceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const min = minPrice.trim();
    const max = maxPrice.trim();
    const error = validatePriceRange(min, max);
    if (error) {
      setPriceError(error);
      return;
    }
    setPriceError(null);
    onPatch({ minPrice: min, maxPrice: max });
  }

  const hasAny = Boolean(
    filters.search ||
      filters.category ||
      filters.size ||
      filters.minPrice ||
      filters.maxPrice,
  );

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h3 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
          Categoría
        </h3>
        <label htmlFor={`${idPrefix}-category`} className="sr-only">
          Categoría
        </label>
        <Select
          id={`${idPrefix}-category`}
          value={filters.category}
          onChange={(event) => onPatch({ category: event.target.value })}
          className="mt-3"
        >
          <option value="">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <h3 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
          Talla
        </h3>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar por talla">
          <button
            type="button"
            onClick={() => onPatch({ size: '' })}
            aria-pressed={filters.size === ''}
            className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              filters.size === ''
                ? 'border-tinta bg-tinta text-hueso'
                : 'border-tinta/20 bg-[#fffdf8] text-tinta hover:border-tinta'
            }`}
          >
            Todas
          </button>
          {CATALOG_SIZE_OPTIONS.map((size) => {
            const active = filters.size === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onPatch({ size: active ? '' : size })}
                aria-pressed={active}
                className={`min-h-9 min-w-10 rounded-full border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-tinta bg-tinta text-hueso'
                    : 'border-tinta/20 bg-[#fffdf8] text-tinta hover:border-tinta'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handlePriceSubmit} noValidate>
        <h3 className="font-display text-sm font-bold tracking-[0.12em] text-tinta uppercase">
          Precio <span className="font-sans text-xs font-normal tracking-normal text-tinta/55 normal-case">(en soles)</span>
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor={`${idPrefix}-min-price`} className="mb-1 block text-xs text-tinta/60">
              Mínimo
            </label>
            <Input
              id={`${idPrefix}-min-price`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="0"
              value={minPrice}
              invalid={Boolean(priceError)}
              onChange={(event) => setMinPrice(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-max-price`} className="mb-1 block text-xs text-tinta/60">
              Máximo
            </label>
            <Input
              id={`${idPrefix}-max-price`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="300"
              value={maxPrice}
              invalid={Boolean(priceError)}
              onChange={(event) => setMaxPrice(event.target.value)}
            />
          </div>
        </div>
        {priceError ? (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700">
            {priceError}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" size="sm" className="mt-3">
          Aplicar precio
        </Button>
      </form>

      {hasAny ? (
        <button
          type="button"
          onClick={() => {
            onClear();
            setPriceError(null);
          }}
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-cobalto underline-offset-2 hover:underline"
        >
          <Icon name="close" size={15} />
          Limpiar filtros
        </button>
      ) : null}
    </div>
  );
}
