import { useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import {
  addCashMovement,
  closeCashSession,
  errorMessage,
  openCashSession,
} from '../../lib/api';
import type { CashSession } from '../../lib/types';
import {
  MANUAL_CASH_MOVEMENT_OPTIONS,
  computeCashCloseSummary,
  parseAmountToCents,
  validateCashClose,
  validateCashMovement,
  validateCashOpen,
  type ManualCashMovementType,
} from '../../logic/admin.ts';
import { formatCents, toCents } from '../../logic/money.ts';
import { formatDateTime } from '../../logic/order.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { LoadingBlock } from '../ui/Spinner';

interface PosCashPanelProps {
  terminalId: string;
  session: CashSession | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onChanged: () => Promise<void>;
}

export function PosCashPanel({
  terminalId,
  session,
  loading,
  error,
  onRefresh,
  onChanged,
}: PosCashPanelProps) {
  const toast = useToast();

  // Apertura
  const [openingAmount, setOpeningAmount] = useState('');
  const [openingNotes, setOpeningNotes] = useState('');
  const [openErrors, setOpenErrors] = useState<FieldErrors>({});
  const [openError, setOpenError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  // Movimiento manual
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveType, setMoveType] = useState<ManualCashMovementType>('DEPOSIT');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveDescription, setMoveDescription] = useState('');
  const [moveErrors, setMoveErrors] = useState<FieldErrors>({});
  const [moveError, setMoveError] = useState<string | null>(null);
  const [savingMove, setSavingMove] = useState(false);

  // Cierre
  const [closeOpen, setCloseOpen] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [closeErrors, setCloseErrors] = useState<FieldErrors>({});
  const [closeError, setCloseError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  async function handleOpen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpenError(null);
    const result = validateCashOpen(openingAmount);
    setOpenErrors(result.errors);
    if (hasErrors(result.errors) || result.value === undefined) return;

    setOpening(true);
    try {
      await openCashSession({
        terminalId,
        openingAmount: result.value,
        openingNotes: openingNotes.trim() || undefined,
      });
      toast.success(`Caja abierta en ${terminalId}.`);
      setOpeningAmount('');
      setOpeningNotes('');
      await onChanged();
    } catch (err) {
      setOpenError(errorMessage(err, 'No pudimos abrir la caja. Inténtalo otra vez.'));
    } finally {
      setOpening(false);
    }
  }

  function openMovementDialog() {
    setMoveType('DEPOSIT');
    setMoveAmount('');
    setMoveDescription('');
    setMoveErrors({});
    setMoveError(null);
    setMoveOpen(true);
  }

  async function handleMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setMoveError(null);
    const result = validateCashMovement({
      type: moveType,
      amount: moveAmount,
      description: moveDescription,
    });
    setMoveErrors(result.errors);
    if (hasErrors(result.errors) || !result.value) return;

    setSavingMove(true);
    try {
      await addCashMovement(session.id, result.value);
      toast.success('Registramos el movimiento de caja.');
      setMoveOpen(false);
      await onChanged();
    } catch (err) {
      setMoveError(errorMessage(err, 'No pudimos registrar el movimiento. Inténtalo otra vez.'));
    } finally {
      setSavingMove(false);
    }
  }

  function openCloseDialog() {
    setCountedCash('');
    setClosingNotes('');
    setCloseErrors({});
    setCloseError(null);
    setCloseOpen(true);
  }

  async function handleClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setCloseError(null);
    const result = validateCashClose(countedCash);
    setCloseErrors(result.errors);
    if (hasErrors(result.errors) || result.value === undefined) return;

    setClosing(true);
    try {
      const expectedCents = toCents(session.expectedCash ?? session.openingAmount);
      const summary = computeCashCloseSummary(expectedCents, parseAmountToCents(countedCash));
      const closed = await closeCashSession(session.id, {
        countedCash: result.value,
        closingNotes: closingNotes.trim() || undefined,
      });
      const differenceCents = toCents(closed.difference ?? summary.differenceCents ?? 0);
      const suffix =
        differenceCents === 0
          ? 'sin diferencias'
          : differenceCents > 0
            ? `con sobrante de ${formatCents(differenceCents, 'PEN')}`
            : `con faltante de ${formatCents(Math.abs(differenceCents), 'PEN')}`;
      toast.success(`Caja cerrada ${suffix}.`);
      setCloseOpen(false);
      await onChanged();
    } catch (err) {
      setCloseError(errorMessage(err, 'No pudimos cerrar la caja. Inténtalo otra vez.'));
    } finally {
      setClosing(false);
    }
  }

  if (loading && !session && !error) {
    return (
      <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8]">
        <LoadingBlock label="Consultando la caja…" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="flex flex-col items-start gap-3 rounded-[1.5rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="flex items-start gap-2">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <span>
            <strong className="block">No pudimos usar la caja {terminalId}.</strong>
            {error}
          </span>
        </p>
        <Button variant="secondary" size="sm" onClick={onRefresh}>
          <Icon name="refresh" size={15} />
          Reintentar
        </Button>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="grid gap-5 rounded-[1.5rem] border border-amber-300/70 bg-amber-50/60 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
              Caja cerrada
            </h2>
            <Badge tone="warning">Terminal {terminalId}</Badge>
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-tinta/70">
            Para cobrar en tienda, abre la caja con el fondo inicial de efectivo. Mientras esté
            abierta podrás registrar ventas, depósitos, retiros y gastos; al cerrarla verás si el
            efectivo cuadra.
          </p>
        </div>

        <form onSubmit={handleOpen} className="flex flex-col gap-3 rounded-2xl border border-tinta/10 bg-[#fffdf8] p-4" noValidate>
          {openError ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {openError}
            </p>
          ) : null}
          <Field
            label="Fondo inicial (S/)"
            htmlFor="cash-opening-amount"
            error={openErrors.openingAmount}
            hint="Efectivo con el que empieza la caja. Puede ser 0."
          >
            <Input
              id="cash-opening-amount"
              value={openingAmount}
              onChange={(event) => {
                setOpeningAmount(event.target.value);
                setOpenErrors({});
              }}
              inputMode="decimal"
              placeholder="150.00"
              invalid={Boolean(openErrors.openingAmount)}
              disabled={opening}
            />
          </Field>
          <Field label="Nota de apertura" htmlFor="cash-opening-notes" optional>
            <Input
              id="cash-opening-notes"
              value={openingNotes}
              onChange={(event) => setOpeningNotes(event.target.value)}
              placeholder="Ej. Turno mañana"
              maxLength={300}
              disabled={opening}
            />
          </Field>
          <Button type="submit" loading={opening} fullWidth>
            <Icon name="banknote" size={17} />
            Abrir caja
          </Button>
        </form>
      </section>
    );
  }

  const expectedCents = toCents(session.expectedCash ?? session.openingAmount);
  const openingCents = toCents(session.openingAmount);
  const countedCents = countedCash.trim() ? parseAmountToCents(countedCash) : null;
  const closeSummary = computeCashCloseSummary(expectedCents, countedCents);

  return (
    <section className="rounded-[1.5rem] border border-emerald-700/20 bg-emerald-50/50 p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-emerald-600"
            />
            <h2 className="font-display text-xl font-bold tracking-tight text-tinta">
              Caja abierta
            </h2>
            <Badge tone="success">Terminal {session.terminalId}</Badge>
          </div>
          <p className="mt-1.5 text-sm text-tinta/70">
            {session.user?.fullName ? (
              <>
                Abierta por <strong className="text-tinta">{session.user.fullName}</strong> ·{' '}
              </>
            ) : (
              'Abierta '
            )}
            {formatDateTime(session.openedAt)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:shrink-0">
          <div className="rounded-xl border border-tinta/10 bg-[#fffdf8] px-3.5 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.12em] text-tinta/50 uppercase">
              Fondo inicial
            </p>
            <p className="mt-0.5 font-display text-base font-extrabold tabular-nums text-tinta">
              {formatCents(openingCents, 'PEN')}
            </p>
          </div>
          <div className="rounded-xl border border-tinta/10 bg-[#fffdf8] px-3.5 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.12em] text-tinta/50 uppercase">
              Efectivo esperado
            </p>
            <p className="mt-0.5 font-display text-base font-extrabold tabular-nums text-tinta">
              {formatCents(expectedCents, 'PEN')}
            </p>
          </div>
          <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
            <Button variant="secondary" size="sm" onClick={openMovementDialog} className="flex-1">
              <Icon name="plus" size={15} />
              Movimiento
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={openCloseDialog}
              className="flex-1 text-red-700 hover:bg-red-50"
            >
              Cerrar caja
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        open={moveOpen}
        onClose={() => {
          if (!savingMove) setMoveOpen(false);
        }}
        title="Movimiento de caja"
        description="Registra efectivo que entra o sale de la caja sin ser una venta."
        size="sm"
      >
        <form onSubmit={handleMovement} className="flex flex-col gap-4" noValidate>
          {moveError ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {moveError}
            </p>
          ) : null}
          <Field label="Tipo" htmlFor="cash-move-type" error={moveErrors.type}>
            <Select
              id="cash-move-type"
              value={moveType}
              onChange={(event) => {
                setMoveType(event.target.value as ManualCashMovementType);
                setMoveErrors({});
              }}
              invalid={Boolean(moveErrors.type)}
              data-autofocus
            >
              {MANUAL_CASH_MOVEMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Monto (S/)" htmlFor="cash-move-amount" error={moveErrors.amount}>
            <Input
              id="cash-move-amount"
              value={moveAmount}
              onChange={(event) => {
                setMoveAmount(event.target.value);
                setMoveErrors({});
              }}
              inputMode="decimal"
              placeholder="20.00"
              invalid={Boolean(moveErrors.amount)}
              disabled={savingMove}
            />
          </Field>
          <Field
            label="Descripción"
            htmlFor="cash-move-description"
            error={moveErrors.description}
            optional
          >
            <Textarea
              id="cash-move-description"
              value={moveDescription}
              onChange={(event) => {
                setMoveDescription(event.target.value);
                setMoveErrors({});
              }}
              placeholder="Ej. Retiro para cambio de sencillo o compra de bolsas."
              rows={2}
              maxLength={300}
              invalid={Boolean(moveErrors.description)}
              disabled={savingMove}
            />
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" size="sm" onClick={() => setMoveOpen(false)} disabled={savingMove}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" loading={savingMove}>
              Registrar movimiento
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={closeOpen}
        onClose={() => {
          if (!closing) setCloseOpen(false);
        }}
        title="Cerrar caja"
        description={`Cuenta el efectivo físico de ${session.terminalId} e ingresa el monto para compararlo con lo esperado.`}
        size="sm"
      >
        <form onSubmit={handleClose} className="flex flex-col gap-4" noValidate>
          {closeError ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {closeError}
            </p>
          ) : null}

          <dl className="space-y-2 rounded-xl border border-tinta/10 bg-[#fffdf8] px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-tinta/65">Efectivo esperado</dt>
              <dd className="font-semibold tabular-nums text-tinta">
                {formatCents(closeSummary.expectedCents, 'PEN')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-tinta/65">Efectivo contado</dt>
              <dd className="font-semibold tabular-nums text-tinta">
                {closeSummary.countedCents !== null
                  ? formatCents(closeSummary.countedCents, 'PEN')
                  : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-dashed border-tinta/15 pt-2">
              <dt className="font-semibold text-tinta">{closeSummary.label}</dt>
              <dd>
                {closeSummary.differenceCents === null ? (
                  <span className="text-xs text-tinta/55">Ingresa el conteo</span>
                ) : (
                  <Badge
                    tone={
                      closeSummary.differenceCents === 0
                        ? 'success'
                        : closeSummary.differenceCents < 0
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {formatCents(Math.abs(closeSummary.differenceCents), 'PEN')}
                  </Badge>
                )}
              </dd>
            </div>
          </dl>

          <Field label="Efectivo contado (S/)" htmlFor="cash-counted" error={closeErrors.countedCash}>
            <Input
              id="cash-counted"
              value={countedCash}
              onChange={(event) => {
                setCountedCash(event.target.value);
                setCloseErrors({});
              }}
              inputMode="decimal"
              placeholder="0.00"
              invalid={Boolean(closeErrors.countedCash)}
              disabled={closing}
              data-autofocus
              autoComplete="off"
            />
          </Field>

          <Field label="Nota de cierre" htmlFor="cash-closing-notes" optional>
            <Textarea
              id="cash-closing-notes"
              value={closingNotes}
              onChange={(event) => setClosingNotes(event.target.value)}
              placeholder="Ej. Turno tarde, sin novedades."
              rows={2}
              maxLength={300}
              disabled={closing}
            />
          </Field>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" size="sm" onClick={() => setCloseOpen(false)} disabled={closing}>
              Volver
            </Button>
            <Button type="submit" variant="danger" size="sm" loading={closing}>
              Cerrar caja
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
