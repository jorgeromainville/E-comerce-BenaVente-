import { useEffect, useState, type FormEvent } from 'react';
import {
  computeChangeCents,
  computePosTotals,
  parseAmountToCents,
  posAvailable,
  validatePosCheckout,
  type PosLine,
  type PosPaymentMethod,
} from '../../logic/admin.ts';
import { formatCents } from '../../logic/money.ts';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { QuantityStepper } from '../ui/QuantityStepper';

export interface PosCheckoutInput {
  method: PosPaymentMethod;
  amountReceived: number | null;
  amountReceivedCents: number | null;
  notes?: string;
}

interface PosTicketProps {
  lines: PosLine[];
  taxRatePercent: number;
  canSell: boolean;
  blockedMessage?: string | null;
  submitting: boolean;
  checkoutError: string | null;
  /** Cambia tras una venta exitosa para limpiar los campos de cobro. */
  resetToken: number;
  onQuantityChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
  onClear: () => void;
  onSubmit: (input: PosCheckoutInput) => void;
}

const METHODS: Array<{ value: PosPaymentMethod; label: string; icon: 'banknote' | 'card' | 'receipt' }> = [
  { value: 'CASH', label: 'Efectivo', icon: 'banknote' },
  { value: 'CARD', label: 'Tarjeta', icon: 'card' },
  { value: 'TRANSFER', label: 'Transferencia', icon: 'receipt' },
];

export function PosTicket({
  lines,
  taxRatePercent,
  canSell,
  blockedMessage,
  submitting,
  checkoutError,
  resetToken,
  onQuantityChange,
  onRemove,
  onClear,
  onSubmit,
}: PosTicketProps) {
  const [method, setMethod] = useState<PosPaymentMethod>('CASH');
  const [receivedText, setReceivedText] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setMethod('CASH');
    setReceivedText('');
    setNotes('');
    setLocalError(null);
  }, [resetToken]);

  const totals = computePosTotals(lines, taxRatePercent);
  const receivedCents = parseAmountToCents(receivedText);
  const changeCents = computeChangeCents(method, totals.totalCents, receivedCents);
  const shortCents =
    method === 'CASH' && receivedCents !== null && receivedCents < totals.totalCents
      ? totals.totalCents - receivedCents
      : 0;

  function handleMethodChange(next: PosPaymentMethod) {
    setMethod(next);
    setLocalError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);

    const amountCents = method === 'CASH' ? receivedCents : null;
    const validation = validatePosCheckout({
      lineCount: lines.length,
      method,
      totalCents: totals.totalCents,
      amountReceivedCents: amountCents,
      canSell,
    });
    if (validation) {
      setLocalError(validation);
      return;
    }

    onSubmit({
      method,
      amountReceivedCents: amountCents,
      amountReceived: amountCents !== null ? amountCents / 100 : null,
      notes: notes.trim() || undefined,
    });
  }

  function fillExact() {
    setReceivedText((totals.totalCents / 100).toFixed(2));
    setLocalError(null);
  }

  return (
    <section
      aria-label="Ticket de venta"
      className="flex flex-col rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-tinta/10 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
            Ticket actual
          </h2>
          <p className="text-xs text-tinta/55">
            {totals.units} {totals.units === 1 ? 'prenda' : 'prendas'} ·{' '}
            {lines.length === 1 ? '1 línea' : `${lines.length} líneas`}
          </p>
        </div>
        {lines.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={onClear} disabled={submitting}>
            <Icon name="trash" size={14} />
            Vaciar
          </Button>
        ) : null}
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-col items-center px-5 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-full bg-cobalto/10 text-cobalto"
          >
            <Icon name="bag" size={22} />
          </span>
          <p className="mt-3 font-display text-base font-bold text-tinta">Ticket vacío</p>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-tinta/60">
            Busca productos a la izquierda y toca una variante para agregarla al cobro.
          </p>
        </div>
      ) : (
        <ul className="max-h-[19rem] divide-y divide-tinta/8 overflow-y-auto px-4 sm:px-5">
          {lines.map((line) => {
            const lineTotal = line.unitPriceCents * line.quantity;
            return (
              <li key={line.variantId} className="flex items-start gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug font-bold text-tinta">{line.productName}</p>
                  <p className="mt-0.5 text-xs text-tinta/60">
                    {line.color} · {line.size} · {line.sku}
                  </p>
                  <p className="mt-1 text-xs text-tinta/60">
                    {formatCents(line.unitPriceCents, 'PEN')} c/u
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <QuantityStepper
                      size="sm"
                      value={line.quantity}
                      min={1}
                      max={Math.max(1, posAvailable(line.stock))}
                      onChange={(next) => onQuantityChange(line.variantId, next)}
                      label={`Cantidad de ${line.productName}`}
                      disabled={submitting}
                    />
                    <button
                      type="button"
                      onClick={() => onRemove(line.variantId)}
                      disabled={submitting}
                      className="inline-flex size-8 items-center justify-center rounded-full text-tinta/55 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                      aria-label={`Quitar ${line.productName} del ticket`}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </div>
                <p className="shrink-0 font-display text-sm font-extrabold whitespace-nowrap text-tinta">
                  {formatCents(lineTotal, 'PEN')}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 border-t border-tinta/10 px-4 py-4 sm:px-5" noValidate>
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-tinta/65">Subtotal</dt>
            <dd className="font-semibold tabular-nums text-tinta">
              {formatCents(totals.subtotalCents, 'PEN')}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 text-xs text-tinta/55">
            <dt>IGV incluido ({taxRatePercent}%)</dt>
            <dd className="tabular-nums">{formatCents(totals.taxCents, 'PEN')}</dd>
          </div>
          <div className="flex items-end justify-between gap-4 border-t border-dashed border-tinta/15 pt-3">
            <dt className="font-display text-lg font-bold text-tinta">Total</dt>
            <dd className="font-display text-2xl font-extrabold tracking-tight tabular-nums text-tinta">
              {formatCents(totals.totalCents, 'PEN')}
            </dd>
          </div>
        </dl>

        <fieldset>
          <legend className="mb-2 text-xs font-bold tracking-[0.12em] text-tinta/55 uppercase">
            Método de pago
          </legend>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Método de pago">
            {METHODS.map((option) => {
              const active = method === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleMethodChange(option.value)}
                  disabled={submitting}
                  className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-1.5 ${
                    active
                      ? 'border-tinta bg-tinta text-hueso'
                      : 'border-tinta/15 bg-hueso/40 text-tinta hover:border-tinta'
                  }`}
                >
                  <Icon name={option.icon} size={15} />
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {method === 'CASH' ? (
          <div className="flex flex-col gap-2">
            <Field label="Efectivo recibido (S/)" htmlFor="pos-received" error={localError && !receivedText ? localError : undefined}>
              <div className="flex gap-2">
                <Input
                  id="pos-received"
                  value={receivedText}
                  onChange={(event) => {
                    setReceivedText(event.target.value);
                    setLocalError(null);
                  }}
                  inputMode="decimal"
                  placeholder="0.00"
                  invalid={Boolean(shortCents) || Boolean(localError && !receivedText)}
                  disabled={submitting}
                  autoComplete="off"
                />
                <Button
                  variant="secondary"
                  size="md"
                  onClick={fillExact}
                  disabled={submitting || lines.length === 0}
                  className="shrink-0"
                >
                  Exacto
                </Button>
              </div>
            </Field>
            {receivedCents !== null && totals.totalCents > 0 ? (
              shortCents > 0 ? (
                <p className="text-xs font-semibold text-red-700" role="status">
                  Falta {formatCents(shortCents, 'PEN')} para cubrir el total.
                </p>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-700/10 px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-emerald-900">Vuelto</span>
                  <span className="font-display text-lg font-extrabold tabular-nums text-emerald-900">
                    {formatCents(changeCents, 'PEN')}
                  </span>
                </div>
              )
            ) : null}
          </div>
        ) : (
          <p className="rounded-xl bg-hueso-dark/40 px-3.5 py-2.5 text-xs leading-relaxed text-tinta/65">
            {method === 'CARD'
              ? 'Cobra con la terminal de tarjetas y registra el ticket como pagado con tarjeta.'
              : 'Confirma la transferencia en la cuenta de la tienda antes de cerrar el ticket.'}
          </p>
        )}

        <Field label="Nota del ticket" htmlFor="pos-notes" optional>
          <Textarea
            id="pos-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej. Cliente frecuente, recoge mañana."
            rows={2}
            maxLength={300}
            disabled={submitting}
          />
        </Field>

        {!canSell && blockedMessage ? (
          <p
            role="status"
            className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950"
          >
            <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
            {blockedMessage}
          </p>
        ) : null}

        {localError && receivedText ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {localError}
          </p>
        ) : null}

        {checkoutError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {checkoutError}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={!canSell || lines.length === 0 || totals.totalCents <= 0}
        >
          <Icon name="receipt" size={18} />
          Cobrar {formatCents(totals.totalCents, 'PEN')}
        </Button>
      </form>
    </section>
  );
}
