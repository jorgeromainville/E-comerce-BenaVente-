import type { ReactNode } from 'react';

interface TableShellProps {
  children: ReactNode;
  minWidth?: string;
  label?: string;
}

export const TH_CLASS =
  'whitespace-nowrap bg-hueso-dark/35 px-4 py-3 text-[11px] font-bold tracking-[0.12em] text-tinta/55 uppercase';
export const TD_CLASS = 'px-4 py-3.5 align-middle';
export const TR_CLASS = 'border-t border-tinta/8';

/** Tabla del panel: tarjeta con scroll horizontal propio para no desbordar en móvil. */
export function TableShell({ children, minWidth = 'min-w-[720px]', label }: TableShellProps) {
  return (
    <div className="max-w-full overflow-hidden rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
      <div className="relative overflow-x-auto">
        <table className={`w-full ${minWidth} border-collapse text-left text-sm`} aria-label={label}>
          {children}
        </table>
      </div>
    </div>
  );
}
