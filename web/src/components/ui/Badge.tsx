import type { ReactNode } from 'react';

export type BadgeTone =
  | 'cobalto'
  | 'tinta'
  | 'hueso'
  | 'outline'
  | 'pending'
  | 'info'
  | 'success'
  | 'danger'
  | 'neutral'
  | 'warning';

const TONES: Record<BadgeTone, string> = {
  cobalto: 'bg-cobalto text-hueso',
  tinta: 'bg-tinta text-hueso',
  hueso: 'bg-hueso-dark text-tinta',
  outline: 'border border-tinta/20 bg-transparent text-tinta',
  pending: 'bg-amber-400/30 text-amber-950',
  info: 'bg-cobalto/10 text-cobalto-dark',
  success: 'bg-emerald-700/12 text-emerald-800',
  danger: 'bg-red-700/12 text-red-800',
  neutral: 'bg-tinta/8 text-tinta/75',
  warning: 'bg-amber-400/30 text-amber-950',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
