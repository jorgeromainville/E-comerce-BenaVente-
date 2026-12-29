import test from 'node:test';
import assert from 'node:assert/strict';
import {
  containedTaxCents,
  convertCents,
  formatCents,
  formatMoney,
  fromCents,
  round2,
  toCents,
} from './money.ts';

test('toCents convierte decimales y strings de Prisma a céntimos enteros', () => {
  assert.equal(toCents(79.9), 7990);
  assert.equal(toCents('149.9'), 14990);
  assert.equal(toCents('0'), 0);
  assert.equal(toCents(null), 0);
  assert.equal(toCents('no-es-numero'), 0);
  assert.equal(toCents(0.1 + 0.2), 30);
});

test('formatCents usa el símbolo correcto y separador de miles', () => {
  assert.equal(formatCents(7990, 'PEN'), 'S/ 79.90');
  assert.equal(formatCents(7990, 'USD'), 'US$ 79.90');
  assert.equal(formatCents(123456, 'PEN'), 'S/ 1,234.56');
  assert.equal(formatCents(5, 'USD'), 'US$ 0.05');
  assert.equal(formatCents(0, 'PEN'), 'S/ 0.00');
  assert.equal(formatMoney('229.9', 'PEN'), 'S/ 229.90');
});

test('convertCents convierte entre PEN y USD con tipo de cambio', () => {
  assert.equal(convertCents(7990, 'PEN', 'USD', 3.75), 2131);
  assert.equal(convertCents(2131, 'USD', 'PEN', 3.75), 7991);
  assert.equal(convertCents(7990, 'PEN', 'PEN', 3.75), 7990);
  // tipo de cambio inválido: no rompe ni convierte
  assert.equal(convertCents(7990, 'PEN', 'USD', 0), 7990);
  assert.equal(convertCents(7990, 'PEN', 'USD', Number.NaN), 7990);
});

test('containedTaxCents calcula el IGV incluido', () => {
  assert.equal(containedTaxCents(11800, 18), 1800);
  assert.equal(containedTaxCents(7990, 18), 1219);
  assert.equal(containedTaxCents(10000, 0), 0);
});

test('round2 y fromCents redondean correctamente', () => {
  assert.equal(round2(1.005), 1.01);
  assert.equal(fromCents(7990), 79.9);
});
