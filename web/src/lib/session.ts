const GUEST_SESSION_KEY = 'bv_cart_session';
const MAX_SESSION_LENGTH = 64;

function newSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `guest_${crypto.randomUUID()}`;
  }
  return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

/** Devuelve el sessionId de invitado existente, sin crear uno nuevo. */
export function getGuestSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(GUEST_SESSION_KEY);
    if (!value || value.length > MAX_SESSION_LENGTH) return null;
    return value;
  } catch {
    return null;
  }
}

/** Devuelve el sessionId de invitado o crea y persiste uno nuevo. */
export function getOrCreateGuestSessionId(): string {
  const existing = getGuestSessionId();
  if (existing) return existing;
  const created = newSessionId();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_SESSION_KEY, created);
    } catch {
      // localStorage no disponible: el carrito vivirá solo en esta pestaña.
    }
  }
  return created;
}

export function clearGuestSessionId(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_SESSION_KEY);
  } catch {
    // sin almacenamiento disponible
  }
}

/** Clave de idempotencia para reintentos seguros de creación de pedidos. */
export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `web-${crypto.randomUUID()}`;
  }
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
