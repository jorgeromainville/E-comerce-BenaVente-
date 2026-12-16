import { Role, SaleStatus } from '../../generated/prisma/client.js';
import {
  canCancelOrder,
  canTransitionOrder,
  stockWasDeducted,
} from './order-status.js';

describe('order status rules', () => {
  it('el cliente solo cancela antes de preparación', () => {
    expect(canCancelOrder(SaleStatus.PENDING_PAYMENT, Role.CUSTOMER)).toBe(true);
    expect(canCancelOrder(SaleStatus.PAID, Role.CUSTOMER)).toBe(true);
    expect(canCancelOrder(SaleStatus.PREPARING, Role.CUSTOMER)).toBe(false);
    expect(canCancelOrder(SaleStatus.SHIPPED, Role.CUSTOMER)).toBe(false);
  });

  it('el staff puede cancelar mientras el pedido no salió', () => {
    expect(canCancelOrder(SaleStatus.PREPARING, Role.ADMIN)).toBe(true);
    expect(canCancelOrder(SaleStatus.PREPARING, Role.WAREHOUSE)).toBe(true);
    expect(canCancelOrder(SaleStatus.SHIPPED, Role.ADMIN)).toBe(false);
  });

  it('solo permite transiciones de cumplimiento válidas', () => {
    expect(canTransitionOrder(SaleStatus.PAID, SaleStatus.PREPARING)).toBe(true);
    expect(canTransitionOrder(SaleStatus.PREPARING, SaleStatus.SHIPPED)).toBe(true);
    expect(canTransitionOrder(SaleStatus.SHIPPED, SaleStatus.DELIVERED)).toBe(true);
    expect(canTransitionOrder(SaleStatus.DELIVERED, SaleStatus.COMPLETED)).toBe(true);
    expect(canTransitionOrder(SaleStatus.PAID, SaleStatus.SHIPPED)).toBe(false);
    expect(canTransitionOrder(SaleStatus.PENDING_PAYMENT, SaleStatus.PREPARING)).toBe(false);
    expect(canTransitionOrder(SaleStatus.COMPLETED, SaleStatus.CANCELLED)).toBe(false);
  });

  it('identifica los estados en los que el stock ya fue descontado', () => {
    expect(stockWasDeducted(SaleStatus.PENDING_PAYMENT)).toBe(false);
    expect(stockWasDeducted(SaleStatus.PAID)).toBe(true);
    expect(stockWasDeducted(SaleStatus.PREPARING)).toBe(true);
    expect(stockWasDeducted(SaleStatus.CANCELLED)).toBe(false);
  });
});
