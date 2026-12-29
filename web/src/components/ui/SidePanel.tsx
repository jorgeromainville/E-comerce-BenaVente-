import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '../../hooks/useDialog';
import { Icon } from './Icon';

interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
}

export function SidePanel({
  open,
  onClose,
  title,
  children,
  footer,
  widthClass = 'max-w-md',
}: SidePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(open, onClose, panelRef);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div
        className="animate-fade-in absolute inset-0 bg-tinta/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`animate-drawer-in relative flex h-full w-full ${widthClass} flex-col bg-hueso shadow-[0_0_80px_rgba(20,20,20,0.35)] outline-none`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-tinta/10 px-5 py-4 sm:px-6">
          <h2 className="font-display text-xl font-bold tracking-tight text-tinta">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-tinta/70 transition-colors hover:bg-tinta/8 hover:text-tinta"
            aria-label="Cerrar panel"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="border-t border-tinta/10 bg-hueso-dark/40 px-5 py-4 sm:px-6">{footer}</div>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}
