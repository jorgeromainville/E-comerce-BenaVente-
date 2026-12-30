import { useEffect, useState } from 'react';
import { errorMessage, getInventoryKardex } from '../../lib/api';
import type { KardexResult } from '../../lib/types';
import {
  inventoryMovementLabel,
  inventoryMovementTone,
} from '../../logic/admin.ts';
import { formatDateTime } from '../../logic/order.ts';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { LoadingBlock } from '../ui/Spinner';
import { AdminPagination } from './AdminPagination';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from './TableShell';

interface KardexDialogProps {
  open: boolean;
  onClose: () => void;
  productId: string | null;
}

const PAGE_SIZE = 10;

export function KardexDialog({ open, onClose, productId }: KardexDialogProps) {
  const [data, setData] = useState<KardexResult | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPage(1);
    setData(null);
    setError(null);
  }, [open, productId]);

  useEffect(() => {
    if (!open || !productId) return;
    let active = true;
    setLoading(true);
    setError(null);
    getInventoryKardex(productId, { page, limit: PAGE_SIZE })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setError(errorMessage(err, 'No pudimos cargar el kárdex del producto.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, productId, page, reloadKey]);

  const product = data?.product ?? null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={product ? `Kárdex · ${product.name}` : 'Kárdex del producto'}
      description="Historial completo de entradas, salidas y reservas por variante, en orden cronológico."
      size="lg"
    >
      {loading && !data ? (
        <LoadingBlock label="Cargando kárdex…" />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{error}</p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Reintentar
          </Button>
        </div>
      ) : data && product ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => (
              <span
                key={variant.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-tinta/12 bg-[#fffdf8] px-3 py-1 text-xs text-tinta/75"
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-tinta/15"
                  style={{ backgroundColor: variant.colorHex ?? '#EDE6DA' }}
                />
                {variant.color} · {variant.size}
                <strong className="tabular-nums text-tinta">{variant.stock} u.</strong>
                {!variant.isActive ? <span className="text-tinta/45">(inactiva)</span> : null}
              </span>
            ))}
          </div>

          {data.movements.length === 0 ? (
            <p className="rounded-xl border border-dashed border-tinta/15 px-4 py-6 text-center text-sm text-tinta/60">
              Este producto todavía no tiene movimientos de inventario.
            </p>
          ) : (
            <>
              <div className={loading ? 'opacity-60 transition-opacity' : ''}>
                <TableShell label="Movimientos de kárdex" minWidth="min-w-[760px]">
                  <thead>
                    <tr>
                      <th className={TH_CLASS}>Fecha</th>
                      <th className={TH_CLASS}>Tipo</th>
                      <th className={TH_CLASS}>Variante</th>
                      <th className={TH_CLASS}>Cantidad</th>
                      <th className={TH_CLASS}>Stock</th>
                      <th className={TH_CLASS}>Referencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.movements.map((movement) => (
                      <tr key={movement.id} className={TR_CLASS}>
                        <td className={`${TD_CLASS} whitespace-nowrap text-xs text-tinta/70`}>
                          {formatDateTime(movement.createdAt)}
                        </td>
                        <td className={TD_CLASS}>
                          <Badge tone={inventoryMovementTone(movement.type) as BadgeTone}>
                            {inventoryMovementLabel(movement.type)}
                          </Badge>
                        </td>
                        <td className={`${TD_CLASS} text-tinta/80`}>
                          {movement.variant
                            ? `${movement.variant.color} · ${movement.variant.size}`
                            : '—'}
                        </td>
                        <td
                          className={`${TD_CLASS} font-bold tabular-nums whitespace-nowrap ${
                            movement.quantity >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {movement.quantity > 0 ? '+' : ''}
                          {movement.quantity}
                        </td>
                        <td className={`${TD_CLASS} text-xs whitespace-nowrap text-tinta/75 tabular-nums`}>
                          {movement.stockBefore} → <strong className="text-tinta">{movement.stockAfter}</strong>
                        </td>
                        <td className={`${TD_CLASS} max-w-56 text-xs text-tinta/65`}>
                          {movement.sale?.code ?? movement.reference ? (
                            <p className="truncate font-medium text-tinta/80">
                              {movement.sale?.code ?? movement.reference}
                            </p>
                          ) : null}
                          {movement.note ? (
                            <p className="mt-0.5 line-clamp-2 leading-snug">{movement.note}</p>
                          ) : null}
                          {movement.user ? (
                            <p className="mt-0.5 text-[11px] text-tinta/45">
                              {movement.user.fullName}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </TableShell>
              </div>
              <AdminPagination meta={data.meta} disabled={loading} onPage={setPage} />
            </>
          )}
        </div>
      ) : null}
    </Dialog>
  );
}
