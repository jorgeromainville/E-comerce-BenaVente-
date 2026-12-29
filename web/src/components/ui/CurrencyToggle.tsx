import type { Currency } from '../../lib/types';

interface CurrencyToggleProps {
  currency: Currency;
  onChange: (currency: Currency) => void;
  className?: string;
}

const OPTIONS: Array<{ value: Currency; label: string; title: string }> = [
  { value: 'PEN', label: 'S/', title: 'Mostrar precios en soles' },
  { value: 'USD', label: 'US$', title: 'Mostrar precios en dólares' },
];

/** Selector segmentado S/ | US$ para la moneda de visualización. */
export function CurrencyToggle({ currency, onChange, className = '' }: CurrencyToggleProps) {
  return (
    <div
      role="group"
      aria-label="Moneda"
      className={`inline-flex items-center rounded-full border border-tinta/15 bg-[#fffdf8]/70 p-0.5 ${className}`}
    >
      {OPTIONS.map((option) => {
        const active = currency === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            title={option.title}
            className={`min-h-8 rounded-full px-3 text-xs font-bold transition-colors ${
              active ? 'bg-tinta text-hueso' : 'text-tinta/65 hover:text-tinta'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
