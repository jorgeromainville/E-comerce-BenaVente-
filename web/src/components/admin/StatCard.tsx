import type { ReactNode } from 'react';
import { Icon, type IconName } from '../ui/Icon';

type StatTone = 'default' | 'accent' | 'warning' | 'success';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: IconName;
  tone?: StatTone;
}

const TONES: Record<StatTone, { card: string; icon: string }> = {
  default: { card: 'border-tinta/10 bg-[#fffdf8]', icon: 'bg-tinta/6 text-tinta' },
  accent: { card: 'border-cobalto/20 bg-cobalto/[0.045]', icon: 'bg-cobalto text-hueso' },
  warning: { card: 'border-amber-500/30 bg-amber-50/70', icon: 'bg-amber-500 text-tinta' },
  success: { card: 'border-emerald-700/20 bg-emerald-50/60', icon: 'bg-emerald-700 text-white' },
};

export function StatCard({ label, value, hint, icon, tone = 'default' }: StatCardProps) {
  const styles = TONES[tone];
  return (
    <div className={`flex min-w-0 items-start gap-3 rounded-[1.25rem] border p-4 ${styles.card}`}>
      <span
        aria-hidden="true"
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
      >
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold tracking-[0.12em] text-tinta/55 uppercase">{label}</p>
        <p className="mt-1 font-display text-xl leading-tight font-extrabold tracking-tight break-words text-tinta sm:text-2xl">
          {value}
        </p>
        {hint ? <p className="mt-1 text-xs leading-snug text-tinta/60">{hint}</p> : null}
      </div>
    </div>
  );
}
