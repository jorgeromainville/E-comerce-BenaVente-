import { useCallback, useEffect, useRef, useState } from 'react';
import { confirmMockpayPayment, createMockpayIntent, errorMessage, getOrder } from '../lib/api';
import type { MockpayIntent, Sale } from '../lib/types';

interface UseMockpayOptions {
  orderId: string;
  orderStatus: string;
  /** Crea la intención automáticamente al montar (si el pedido sigue pendiente). */
  autoStart?: boolean;
  onUpdate?: (order: Sale) => void;
  onPaid?: () => void;
}

interface UseMockpayResult {
  intent: MockpayIntent | null;
  creating: boolean;
  confirming: boolean;
  error: string | null;
  paid: boolean;
  start: () => Promise<void>;
  confirm: () => Promise<void>;
}

const POLL_INTERVAL_MS = 4000;

/**
 * Flujo de pago MockPay (sandbox): crea la intención, consulta el pedido
 * periódicamente mientras sigue pendiente y permite confirmar el pago.
 */
export function useMockpay({
  orderId,
  orderStatus,
  autoStart = false,
  onUpdate,
  onPaid,
}: UseMockpayOptions): UseMockpayResult {
  const [intent, setIntent] = useState<MockpayIntent | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);

  const startedRef = useRef(false);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const lastOrderIdRef = useRef(orderId);
  const onUpdateRef = useRef(onUpdate);
  const onPaidRef = useRef(onPaid);
  onUpdateRef.current = onUpdate;
  onPaidRef.current = onPaid;

  // Reinicia el flujo solo cuando cambia el pedido (no en el doble montaje de StrictMode).
  useEffect(() => {
    if (lastOrderIdRef.current === orderId) return;
    lastOrderIdRef.current = orderId;
    startedRef.current = false;
    inFlightRef.current = null;
    setIntent(null);
    setCreating(false);
    setConfirming(false);
    setError(null);
    setPaid(false);
  }, [orderId]);

  const start = useCallback(async (): Promise<void> => {
    if (inFlightRef.current) return inFlightRef.current;
    if (startedRef.current) return;
    startedRef.current = true;
    setCreating(true);
    setError(null);
    const request = createMockpayIntent(orderId)
      .then((result) => {
        setIntent(result);
      })
      .catch((err) => {
        startedRef.current = false;
        setError(errorMessage(err, 'No pudimos iniciar el pago con MockPay. Inténtalo otra vez.'));
      })
      .finally(() => {
        setCreating(false);
        inFlightRef.current = null;
      });
    inFlightRef.current = request;
    return request;
  }, [orderId]);

  useEffect(() => {
    if (autoStart && orderStatus === 'PENDING_PAYMENT') {
      void start();
    }
  }, [autoStart, orderStatus, start]);

  // Polling mientras la intención está activa y el pedido sigue pendiente de pago.
  useEffect(() => {
    if (!intent || orderStatus !== 'PENDING_PAYMENT' || paid) return;
    let cancelled = false;

    async function check() {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const fresh = await getOrder(orderId);
        if (cancelled) return;
        onUpdateRef.current?.(fresh);
        if (fresh.status === 'PAID') {
          setPaid(true);
          onPaidRef.current?.();
        }
      } catch {
        // Se reintenta en el siguiente ciclo.
      }
    }

    const interval = window.setInterval(() => {
      void check();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [intent, orderStatus, paid, orderId]);

  const confirm = useCallback(async (): Promise<void> => {
    if (confirming) return;
    setConfirming(true);
    setError(null);
    try {
      const result = await confirmMockpayPayment(orderId);
      const fresh = await getOrder(orderId).catch(() => null);
      if (fresh) onUpdateRef.current?.(fresh);
      if (result.saleStatus === 'PAID' || fresh?.status === 'PAID') {
        setPaid(true);
        onPaidRef.current?.();
      } else {
        setError('MockPay no confirmó el pago. Inténtalo otra vez.');
      }
    } catch (err) {
      setError(errorMessage(err, 'No pudimos confirmar el pago. Inténtalo otra vez.'));
    } finally {
      setConfirming(false);
    }
  }, [confirming, orderId]);

  return { intent, creating, confirming, error, paid, start, confirm };
}
