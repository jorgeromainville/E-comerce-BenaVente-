import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '../components/ui/Icon';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (tone: ToastTone, message: string) => void;
  dismissToast: (id: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, { box: string; icon: IconName; iconWrap: string }> = {
  success: { box: 'border-emerald-900/15', icon: 'check', iconWrap: 'bg-emerald-700 text-white' },
  error: { box: 'border-red-900/20', icon: 'alert', iconWrap: 'bg-red-700 text-white' },
  warning: { box: 'border-amber-900/20', icon: 'alert', iconWrap: 'bg-amber-500 text-tinta' },
  info: { box: 'border-tinta/15', icon: 'info', iconWrap: 'bg-tinta text-hueso' },
};

let toastCounter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (tone: ToastTone, message: string) => {
      toastCounter += 1;
      const id = `toast-${Date.now()}-${toastCounter}`;
      setToasts((current) => [...current.slice(-3), { id, tone, message }]);
      const timer = setTimeout(
        () => dismissToast(id),
        tone === 'error' ? 6500 : 4500,
      );
      timers.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) clearTimeout(timer);
      map.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      pushToast,
      dismissToast,
      success: (message) => pushToast('success', message),
      error: (message) => pushToast('error', message),
      info: (message) => pushToast('info', message),
      warning: (message) => pushToast('warning', message),
    }),
    [toasts, pushToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[120] flex flex-col items-center gap-2 px-4 pb-4 sm:items-end sm:px-6 sm:pb-6"
              aria-live="polite"
              aria-atomic="false"
            >
              {toasts.map((toast) => {
                const style = TONE_STYLES[toast.tone];
                return (
                  <div
                    key={toast.id}
                    role={toast.tone === 'error' ? 'alert' : 'status'}
                    className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-[#fffdf8] px-4 py-3 text-sm text-tinta shadow-[0_16px_40px_rgba(20,20,20,0.18)] ${style.box}`}
                  >
                    <span
                      className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${style.iconWrap}`}
                      aria-hidden="true"
                    >
                      <Icon name={style.icon} size={14} />
                    </span>
                    <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
                    <button
                      type="button"
                      onClick={() => dismissToast(toast.id)}
                      className="-mr-1 -mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-tinta/60 transition-colors hover:bg-tinta/5 hover:text-tinta"
                      aria-label="Cerrar aviso"
                    >
                      <Icon name="close" size={15} />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast debe usarse dentro de ToastProvider');
  return context;
}
