export type SaleStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PREPARING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED';

export type DeliveryType = 'PICKUP' | 'DELIVERY';
export type PaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER' | 'ONLINE';
export type Role = 'ADMIN' | 'CASHIER' | 'WAREHOUSE' | 'CUSTOMER';

export type StatusTone = 'pending' | 'info' | 'success' | 'danger' | 'neutral';

export const ORDER_STATUS_LABELS: Record<SaleStatus, string> = {
  PENDING_PAYMENT: 'Pendiente de pago',
  PAID: 'Pagado',
  PREPARING: 'En preparación',
  SHIPPED: 'En camino',
  DELIVERED: 'Entregado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
};

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status as SaleStatus] ?? status;
}

export function orderStatusTone(status: string): StatusTone {
  switch (status) {
    case 'PENDING_PAYMENT':
      return 'pending';
    case 'PAID':
    case 'COMPLETED':
      return 'success';
    case 'PREPARING':
    case 'SHIPPED':
    case 'DELIVERED':
      return 'info';
    case 'CANCELLED':
    case 'REFUNDED':
      return 'danger';
    default:
      return 'neutral';
  }
}

/** El cliente solo puede cancelar pedidos pendientes de pago o ya pagados (antes de preparación). */
export function canCustomerCancel(status: string, role: Role = 'CUSTOMER'): boolean {
  if (role !== 'CUSTOMER') return false;
  return status === 'PENDING_PAYMENT' || status === 'PAID';
}

/** Un pedido pendiente de pago puede ir a la pasarela MockPay. */
export function canPayOrder(status: string): boolean {
  return status === 'PENDING_PAYMENT';
}

export function isOrderFinal(status: string): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED' || status === 'REFUNDED';
}

/** Suma las unidades de todas las líneas de un pedido o carrito. */
export function countUnits(items: ReadonlyArray<{ quantity: number }>): number {
  return items.reduce(
    (total, item) => total + (Number.isFinite(item.quantity) ? item.quantity : 0),
    0,
  );
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  REFUNDED: 'Reembolsado',
};

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status as PaymentStatus] ?? status;
}

export function deliveryTypeLabel(type: string): string {
  if (type === 'PICKUP') return 'Recojo en tienda';
  if (type === 'DELIVERY') return 'Envío a domicilio';
  return type;
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'CARD':
      return 'Tarjeta (MockPay)';
    case 'TRANSFER':
      return 'Transferencia (MockPay)';
    case 'ONLINE':
      return 'Pago en línea (MockPay)';
    case 'CASH':
      return 'Efectivo';
    default:
      return method;
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  CASHIER: 'Vendedor',
  WAREHOUSE: 'Almacén',
  CUSTOMER: 'Cliente',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role as Role] ?? role;
}

export function isStaffRole(role: string): boolean {
  return role === 'ADMIN' || role === 'CASHIER' || role === 'WAREHOUSE';
}

/** Estados por los que pasa un pedido online en su línea de tiempo (informativo). */
export function customerOrderSteps(deliveryType: string): Array<{ status: SaleStatus; label: string }> {
  const steps: SaleStatus[] = ['PENDING_PAYMENT', 'PAID', 'PREPARING'];
  if (deliveryType === 'DELIVERY') steps.push('SHIPPED');
  steps.push('DELIVERED', 'COMPLETED');
  return steps.map((status) => ({
    status,
    label:
      deliveryType === 'PICKUP' && status === 'DELIVERED'
        ? 'Recogido'
        : ORDER_STATUS_LABELS[status],
  }));
}

export interface AddressLike {
  recipientName: string;
  line1: string;
  line2?: string | null;
  district?: string | null;
  city: string;
  region?: string | null;
  reference?: string | null;
}

/** Línea de dirección legible, en el mismo formato que usa la API. */
export function formatAddressLine(address: AddressLike): string {
  const parts = [
    address.line1,
    address.line2,
    address.district,
    address.city,
    address.region,
  ].filter((part): part is string => Boolean(part && part.trim()));

  return `${address.recipientName} — ${parts.join(', ')}${
    address.reference ? ` (Ref: ${address.reference})` : ''
  }`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
