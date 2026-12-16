import { Role, SaleStatus } from '../../generated/prisma/client.js';

export const CUSTOMER_CANCELLABLE_STATUSES: SaleStatus[] = [
  SaleStatus.PENDING_PAYMENT,
  SaleStatus.PAID,
];

export const STAFF_CANCELLABLE_STATUSES: SaleStatus[] = [
  SaleStatus.PENDING_PAYMENT,
  SaleStatus.PAID,
  SaleStatus.PREPARING,
];

export const STAFF_FULFILLMENT_TRANSITIONS: Partial<
  Record<SaleStatus, SaleStatus[]>
> = {
  [SaleStatus.PAID]: [SaleStatus.PREPARING],
  [SaleStatus.PREPARING]: [SaleStatus.SHIPPED],
  [SaleStatus.SHIPPED]: [SaleStatus.DELIVERED],
  [SaleStatus.DELIVERED]: [SaleStatus.COMPLETED],
};

export function stockWasDeducted(status: SaleStatus): boolean {
  return (
    status === SaleStatus.PAID ||
    status === SaleStatus.PREPARING ||
    status === SaleStatus.SHIPPED ||
    status === SaleStatus.DELIVERED ||
    status === SaleStatus.COMPLETED
  );
}

export function canCancelOrder(status: SaleStatus, role: Role): boolean {
  if (role === Role.CUSTOMER) {
    return CUSTOMER_CANCELLABLE_STATUSES.includes(status);
  }
  return STAFF_CANCELLABLE_STATUSES.includes(status);
}

export function canTransitionOrder(
  from: SaleStatus,
  to: SaleStatus,
): boolean {
  if (to === SaleStatus.CANCELLED) {
    return STAFF_CANCELLABLE_STATUSES.includes(from);
  }
  return STAFF_FULFILLMENT_TRANSITIONS[from]?.includes(to) ?? false;
}
