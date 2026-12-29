import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCartSummary, discountPercent } from './cart.ts';

const settings = {
  shippingCostPenCents: 1200,
  freeShippingThresholdPenCents: 15000,
  taxRatePercent: 18,
};

test('carrito vacío: totales en cero y sin envío', () => {
  const summary = computeCartSummary([], 'DELIVERY', settings);
  assert.equal(summary.itemCount, 0);
  assert.equal(summary.subtotalPenCents, 0);
  assert.equal(summary.shippingPenCents, 0);
  assert.equal(summary.totalPenCents, 0);
  assert.equal(summary.taxIncludedPenCents, 0);
  assert.equal(summary.freeShippingRemainingPenCents, 0);
});

test('delivery bajo el umbral cobra envío y calcula cuánto falta', () => {
  const summary = computeCartSummary(
    [{ quantity: 1, unitPricePenCents: 7990 }],
    'DELIVERY',
    settings,
  );
  assert.equal(summary.subtotalPenCents, 7990);
  assert.equal(summary.shippingPenCents, 1200);
  assert.equal(summary.totalPenCents, 9190);
  assert.equal(summary.freeShippingRemainingPenCents, 7010);
  assert.equal(summary.qualifiesFreeShipping, false);
  assert.equal(summary.taxIncludedPenCents, 1219);
  assert.ok(Math.abs(summary.freeShippingProgress - 7990 / 15000) < 1e-9);
});

test('delivery desde el umbral exacto tiene envío gratis', () => {
  const summary = computeCartSummary(
    [{ quantity: 2, unitPricePenCents: 7500 }],
    'DELIVERY',
    settings,
  );
  assert.equal(summary.subtotalPenCents, 15000);
  assert.equal(summary.shippingPenCents, 0);
  assert.equal(summary.totalPenCents, 15000);
  assert.equal(summary.freeShippingRemainingPenCents, 0);
  assert.equal(summary.qualifiesFreeShipping, true);
  assert.equal(summary.freeShippingProgress, 1);
});

test('recojo en tienda siempre es gratis, aunque no llegue al umbral', () => {
  const summary = computeCartSummary(
    [{ quantity: 1, unitPricePenCents: 5990 }],
    'PICKUP',
    settings,
  );
  assert.equal(summary.shippingPenCents, 0);
  assert.equal(summary.totalPenCents, 5990);
  assert.equal(summary.isFreeShipping, true);
  assert.equal(summary.freeShippingRemainingPenCents, 0);
});

test('sin regla de envío gratis (umbral 0) siempre cobra el envío de delivery', () => {
  const summary = computeCartSummary(
    [{ quantity: 1, unitPricePenCents: 50000 }],
    'DELIVERY',
    { ...settings, freeShippingThresholdPenCents: 0 },
  );
  assert.equal(summary.shippingPenCents, 1200);
  assert.equal(summary.totalPenCents, 51200);
  assert.equal(summary.hasFreeShippingRule, false);
  assert.equal(summary.freeShippingRemainingPenCents, 0);
});

test('descuento porcentual', () => {
  assert.equal(discountPercent(79.9, 99.9), 20);
  assert.equal(discountPercent(94.9, 119.9), 21);
  assert.equal(discountPercent(79.9, null), 0);
  assert.equal(discountPercent(100, 90), 0);
});
