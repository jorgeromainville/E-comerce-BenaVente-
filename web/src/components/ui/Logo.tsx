import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  onClick?: () => void;
  showWordmark?: boolean;
}

export function Logo({ className = '', onClick, showWordmark = true }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-lg sm:gap-2.5 ${className}`}
      aria-label="BenaVente — Ir al inicio"
    >
      <svg viewBox="0 0 64 64" width="36" height="36" className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-hidden="true" focusable="false">
        <rect width="64" height="64" rx="15" fill="#1F3CFF" />
        <path
          d="M 21 15 V 49 M 21 16 H 34 C 43 16 43 31 34 31 H 21 M 21 32 H 36 C 46 32 46 48 36 48 H 21"
          fill="none"
          stroke="#F3EEE4"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark ? (
        <span className="font-display text-[1.25rem] leading-none font-extrabold tracking-[-0.035em] text-tinta sm:text-[1.45rem]">
          Bena<span className="text-cobalto">Vente</span>
        </span>
      ) : null}
    </Link>
  );
}
