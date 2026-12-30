import type { ReactNode } from 'react';
import { Icon, type IconName } from '../ui/Icon';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon = 'info',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-tinta/15 bg-[#fffdf8]/60 px-5 py-10 text-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-cobalto/10 text-cobalto"
      >
        <Icon name={icon} size={20} />
      </span>
      <p className="mt-3 font-display text-lg font-bold text-tinta">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm leading-relaxed text-tinta/60">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
