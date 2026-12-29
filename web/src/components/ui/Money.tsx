import { useSettings } from '../../context/SettingsContext';
import { convertCents, formatCents, otherCurrency, type Currency } from '../../logic/money.ts';

interface MoneyProps {
  /** Importe en céntimos de la moneda `from`. */
  amountCents: number;
  /** Moneda en la que está expresado el importe (por defecto, soles). */
  from?: Currency;
  /** Tipo de cambio a usar (por defecto, el de la tienda). */
  rate?: number;
  /** Muestra la equivalencia en la otra moneda. */
  showSecondary?: boolean;
  /** Si es false, la equivalencia va debajo en lugar de en la misma línea. */
  inline?: boolean;
  className?: string;
  secondaryClassName?: string;
}

/**
 * Muestra un importe en la moneda de visualización elegida (S/ o US$)
 * y, opcionalmente, su equivalencia en la otra moneda.
 */
export function Money({
  amountCents,
  from = 'PEN',
  rate,
  showSecondary = true,
  inline = true,
  className = '',
  secondaryClassName = 'text-xs font-medium text-tinta/65',
}: MoneyProps) {
  const { currency, penPerUsd } = useSettings();
  const exchangeRate = rate ?? penPerUsd;

  const primaryCents = convertCents(amountCents, from, currency, exchangeRate);
  const secondaryCurrency = otherCurrency(currency);
  const secondaryCents = convertCents(amountCents, from, secondaryCurrency, exchangeRate);

  const primary = formatCents(primaryCents, currency);
  const secondary = formatCents(secondaryCents, secondaryCurrency);

  if (!showSecondary) {
    return <span className={className}>{primary}</span>;
  }

  if (inline) {
    return (
      <span className={className}>
        {primary}
        <span className={secondaryClassName}> · {secondary}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-col ${className}`}>
      <span>{primary}</span>
      <span className={secondaryClassName}>{secondary}</span>
    </span>
  );
}
