import test from 'node:test';
import assert from 'node:assert/strict';
import {
  availableStock,
  firstAvailableSize,
  getInitialSelection,
  isColorAvailable,
  isSizeAvailable,
  selectColor,
  stockState,
  totalAvailableStock,
  uniqueColors,
  uniqueSizes,
} from './variants.ts';

const variants = [
  { id: '1', size: 'M', color: 'Hueso', colorHex: '#EDE6DA', stock: 5, reservedStock: 0 },
  { id: '2', size: 'S', color: 'Hueso', colorHex: '#EDE6DA', stock: 0, reservedStock: 0 },
  { id: '3', size: 'L', color: 'Hueso', colorHex: '#EDE6DA', stock: 2, reservedStock: 1 },
  { id: '4', size: 'S', color: 'Negro', colorHex: '#151515', stock: 3, reservedStock: 0 },
  { id: '5', size: 'M', color: 'Negro', colorHex: '#151515', stock: 0, reservedStock: 0 },
  { id: '6', size: 'L', color: 'Negro', colorHex: '#151515', stock: 4, reservedStock: 0 },
];

test('availableStock descuenta reservas y nunca es negativo', () => {
  assert.equal(availableStock({ stock: 5, reservedStock: 2 }), 3);
  assert.equal(availableStock({ stock: 1, reservedStock: 4 }), 0);
  assert.equal(availableStock(null), 0);
});

test('totalAvailableStock suma solo unidades vendibles', () => {
  assert.equal(totalAvailableStock(variants), 5 + 0 + 1 + 3 + 0 + 4);
});

test('uniqueColors y uniqueSizes conservan orden y ordenan tallas', () => {
  assert.deepEqual(uniqueColors(variants), [
    { name: 'Hueso', hex: '#EDE6DA' },
    { name: 'Negro', hex: '#151515' },
  ]);
  assert.deepEqual(uniqueSizes(variants), ['S', 'M', 'L']);
  assert.deepEqual(
    uniqueSizes([
      { id: 'a', size: '36', color: 'A', stock: 1 },
      { id: 'b', size: '28', color: 'A', stock: 1 },
      { id: 'c', size: '30', color: 'A', stock: 1 },
      { id: 'd', size: 'XL', color: 'A', stock: 1 },
      { id: 'e', size: 'S', color: 'A', stock: 1 },
    ]),
    ['S', 'XL', '28', '30', '36'],
  );
});

test('disponibilidad por color y talla', () => {
  assert.equal(isColorAvailable(variants, 'Hueso'), true);
  assert.equal(isColorAvailable(variants, 'Negro'), true);
  assert.equal(isColorAvailable(variants, 'Azul'), false);
  assert.equal(isSizeAvailable(variants, 'Hueso', 'M'), true);
  assert.equal(isSizeAvailable(variants, 'Hueso', 'S'), false);
  assert.equal(isSizeAvailable(variants, 'Negro', 'M'), false);
  assert.equal(isSizeAvailable(variants, 'Negro', 'L'), true);
});

test('selección inicial elige la primera combinación con stock', () => {
  assert.deepEqual(getInitialSelection(variants), { color: 'Hueso', size: 'M' });
  assert.deepEqual(getInitialSelection([{ id: 'x', size: 'S', color: 'Único', stock: 0 }]), {
    color: 'Único',
    size: 'S',
  });
  assert.equal(getInitialSelection([]), null);
});

test('cambiar de color mantiene la talla si está disponible o elige otra', () => {
  assert.deepEqual(selectColor(variants, { color: 'Hueso', size: 'M' }, 'Negro'), {
    color: 'Negro',
    size: 'S',
  });
  assert.deepEqual(selectColor(variants, { color: 'Hueso', size: 'L' }, 'Negro'), {
    color: 'Negro',
    size: 'L',
  });
  assert.equal(firstAvailableSize(variants, 'Negro'), 'S');
  assert.equal(firstAvailableSize(variants, 'Azul'), null);
});

test('stockState clasifica agotado, stock bajo y disponible', () => {
  assert.equal(stockState(0), 'out');
  assert.equal(stockState(3), 'low');
  assert.equal(stockState(4), 'in');
  assert.equal(stockState(2, 1), 'in');
});
