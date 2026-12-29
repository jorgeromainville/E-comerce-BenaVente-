import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canCustomerCancel,
  canPayOrder,
  countUnits,
  customerOrderSteps,
  deliveryTypeLabel,
  formatAddressLine,
  isOrderFinal,
  isStaffRole,
  orderStatusLabel,
  orderStatusTone,
  paymentMethodLabel,
  paymentStatusLabel,
  roleLabel,
} from './order.ts';

test('etiquetas y tonos de estado de pedido', () => {
  assert.equal(orderStatusLabel('PENDING_PAYMENT'), 'Pendiente de pago');
  assert.equal(orderStatusLabel('PAID'), 'Pagado');
  assert.equal(orderStatusLabel('DESCONOCIDO'), 'DESCONOCIDO');
  assert.equal(orderStatusTone('PENDING_PAYMENT'), 'pending');
  assert.equal(orderStatusTone('PAID'), 'success');
  assert.equal(orderStatusTone('SHIPPED'), 'info');
  assert.equal(orderStatusTone('CANCELLED'), 'danger');
});

test('el cliente solo puede cancelar pendiente de pago o pagado', () => {
  assert.equal(canCustomerCancel('PENDING_PAYMENT'), true);
  assert.equal(canCustomerCancel('PAID'), true);
  assert.equal(canCustomerCancel('PREPARING'), false);
  assert.equal(canCustomerCancel('SHIPPED'), false);
  assert.equal(canCustomerCancel('COMPLETED'), false);
  assert.equal(canCustomerCancel('CANCELLED'), false);
  assert.equal(canCustomerCancel('PAID', 'ADMIN'), false);
});

test('solo se paga un pedido pendiente de pago', () => {
  assert.equal(canPayOrder('PENDING_PAYMENT'), true);
  assert.equal(canPayOrder('PAID'), false);
  assert.equal(canPayOrder('CANCELLED'), false);
});

test('countUnits suma las cantidades de todas las líneas', () => {
  assert.equal(countUnits([]), 0);
  assert.equal(countUnits([{ quantity: 1 }]), 1);
  assert.equal(countUnits([{ quantity: 2 }, { quantity: 3 }]), 5);
  assert.equal(countUnits([{ quantity: 2 }, { quantity: Number.NaN }]), 2);
});

test('pasos del pedido según tipo de entrega', () => {
  assert.deepEqual(
    customerOrderSteps('DELIVERY').map((step) => step.status),
    ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'SHIPPED', 'DELIVERED', 'COMPLETED'],
  );
  const pickup = customerOrderSteps('PICKUP');
  assert.deepEqual(
    pickup.map((step) => step.status),
    ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'DELIVERED', 'COMPLETED'],
  );
  assert.equal(pickup.find((step) => step.status === 'DELIVERED')?.label, 'Recogido');
});

test('formatAddressLine arma la dirección igual que la API', () => {
  assert.equal(
    formatAddressLine({
      recipientName: 'Lucía Fernández',
      line1: 'Av. José Pardo 410',
      line2: 'dpto. 502',
      district: 'Miraflores',
      city: 'Lima',
      region: 'Lima',
      reference: 'Frente al parque',
    }),
    'Lucía Fernández — Av. José Pardo 410, dpto. 502, Miraflores, Lima, Lima (Ref: Frente al parque)',
  );
  assert.equal(
    formatAddressLine({
      recipientName: 'Lucía Fernández',
      line1: 'Av. Larco 345',
      line2: '',
      district: null,
      city: 'Lima',
    }),
    'Lucía Fernández — Av. Larco 345, Lima',
  );
});

test('etiquetas de pago, entrega, roles y estados finales', () => {
  assert.equal(paymentStatusLabel('APPROVED'), 'Aprobado');
  assert.equal(deliveryTypeLabel('PICKUP'), 'Recojo en tienda');
  assert.equal(deliveryTypeLabel('DELIVERY'), 'Envío a domicilio');
  assert.equal(paymentMethodLabel('CARD'), 'Tarjeta (MockPay)');
  assert.equal(roleLabel('CUSTOMER'), 'Cliente');
  assert.equal(isStaffRole('ADMIN'), true);
  assert.equal(isStaffRole('CUSTOMER'), false);
  assert.equal(isOrderFinal('COMPLETED'), true);
  assert.equal(isOrderFinal('CANCELLED'), true);
  assert.equal(isOrderFinal('PAID'), false);
});
