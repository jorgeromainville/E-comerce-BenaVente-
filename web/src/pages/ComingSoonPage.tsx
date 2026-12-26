import { Link } from 'react-router-dom';
import { ApiStatus } from '../components/ApiStatus';

export function ComingSoonPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          Bena<span className="text-cobalto">Vente</span>
        </Link>
        <span className="rounded-full border border-tinta/15 px-3 py-1 text-xs font-medium tracking-wide text-tinta/60 uppercase">
          Próximamente
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-10 sm:px-8">
        <p className="mb-5 text-xs font-semibold tracking-[0.2em] text-cobalto uppercase">
          Ropa funcional peruana
        </p>
        <h1 className="max-w-3xl font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-7xl lg:text-8xl">
          Estamos cosiendo la tienda.
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-relaxed text-tinta/70">
          Muy pronto vas a poder explorar el catálogo, comprar en línea y pagar en
          soles o dólares. Precios en <strong>S/</strong> con equivalencia en{' '}
          <strong>US$</strong>.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            to="/tienda"
            className="inline-flex items-center justify-center rounded-full bg-tinta px-6 py-3 text-sm font-semibold text-hueso transition-colors hover:bg-cobalto"
          >
            Ver adelanto del catálogo
          </Link>
          <span className="text-sm text-tinta/50">Fase 3 · Próximamente</span>
        </div>
      </main>

      <footer className="border-t border-tinta/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <ApiStatus />
          <p className="text-xs text-tinta/45">
            © {new Date().getFullYear()} BenaVente. Hecho en Perú.
          </p>
        </div>
      </footer>
    </div>
  );
}
