import { buildPageList } from '../../logic/catalog.ts';
import type { PaginationMeta } from '../../lib/types';
import { Icon } from '../ui/Icon';

interface AdminPaginationProps {
  meta: PaginationMeta;
  onPage: (page: number) => void;
  disabled?: boolean;
}

const BUTTON =
  'inline-flex min-h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40';

export function AdminPagination({ meta, onPage, disabled = false }: AdminPaginationProps) {
  if (meta.totalPages <= 1) return null;
  const pages = buildPageList(meta.page, meta.totalPages);

  return (
    <nav
      aria-label="Paginación de resultados"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-xs text-tinta/60" aria-live="polite">
        {meta.total} {meta.total === 1 ? 'resultado' : 'resultados'} · página {meta.page} de{' '}
        {meta.totalPages}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onPage(meta.page - 1)}
          disabled={disabled || meta.page <= 1}
          className={`${BUTTON} text-tinta hover:bg-tinta/8`}
          aria-label="Página anterior"
        >
          <Icon name="arrowLeft" size={15} />
        </button>
        {pages.map((token, index) =>
          token === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="px-1 text-tinta/45" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              onClick={() => onPage(token)}
              disabled={disabled}
              aria-current={token === meta.page ? 'page' : undefined}
              className={`${BUTTON} ${
                token === meta.page ? 'bg-tinta text-hueso' : 'text-tinta hover:bg-tinta/8'
              }`}
            >
              {token}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPage(meta.page + 1)}
          disabled={disabled || meta.page >= meta.totalPages}
          className={`${BUTTON} text-tinta hover:bg-tinta/8`}
          aria-label="Página siguiente"
        >
          <Icon name="arrowRight" size={15} />
        </button>
      </div>
    </nav>
  );
}
