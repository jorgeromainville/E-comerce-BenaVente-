import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';

interface AuthShellProps {
  children: ReactNode;
  /** Texto del enlace superior para volver. */
  backTo?: string;
  backLabel?: string;
}

export function AuthShell({
  children,
  backTo = '/',
  backLabel = 'Volver a la tienda',
}: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-hueso">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-tinta/70 transition-colors hover:bg-tinta/6 hover:text-tinta"
        >
          <Icon name="arrowLeft" size={16} />
          {backLabel}
        </Link>
      </header>

      <main className="relative flex flex-1 items-start justify-center overflow-hidden px-5 py-6 sm:items-center sm:px-8 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 size-80 rounded-full bg-cobalto/8 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-hueso-dark/80 blur-2xl"
        />
        <div className="relative w-full max-w-md">{children}</div>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 py-5 text-center text-xs text-tinta/50 sm:px-8">
        © {new Date().getFullYear()} BenaVente · Ropa funcional hecha en Perú
      </footer>
    </div>
  );
}
