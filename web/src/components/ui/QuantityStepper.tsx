import { Icon } from './Icon';

interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  label?: string;
  size?: 'sm' | 'md';
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  label = 'Cantidad',
  size = 'md',
}: QuantityStepperProps) {
  const safeMax = Math.max(min, max);
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < safeMax;
  const buttonSize = size === 'sm' ? 'size-8' : 'size-10';
  const textSize = size === 'sm' ? 'min-w-7 text-sm' : 'min-w-9 text-sm';

  return (
    <div
      className="inline-flex items-center rounded-full border border-tinta/20 bg-[#fffdf8] p-0.5"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={!canDecrease}
        className={`${buttonSize} inline-flex items-center justify-center rounded-full text-tinta transition-colors hover:bg-tinta/8 disabled:pointer-events-none disabled:opacity-35`}
        aria-label="Disminuir cantidad"
      >
        <Icon name="minus" size={15} />
      </button>
      <span className={`${textSize} text-center font-semibold tabular-nums text-tinta`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        disabled={!canIncrease}
        className={`${buttonSize} inline-flex items-center justify-center rounded-full text-tinta transition-colors hover:bg-tinta/8 disabled:pointer-events-none disabled:opacity-35`}
        aria-label="Aumentar cantidad"
      >
        <Icon name="plus" size={15} />
      </button>
    </div>
  );
}
