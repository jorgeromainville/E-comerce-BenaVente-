import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJUSTMENT_TYPE_OPTIONS,
  ADMIN_NAV,
  addPosLine,
  adminHomePath,
  adminNavFor,
  adminSectionForPath,
  canAccessAdmin,
  canAccessAdminPath,
  canStaffCancel,
  cashMovementIncoming,
  cashMovementLabel,
  cashMovementSignedCents,
  computeCashCloseSummary,
  computeChangeCents,
  computeExpectedCashCents,
  computePosTotals,
  emptyProductForm,
  emptyUserForm,
  emptyVariantForm,
  formatShortDay,
  inventoryMovementLabel,
  inventoryMovementTone,
  maxSalesRevenue,
  nextOrderAction,
  orderStatusSummary,
  parseAmountToCents,
  parseMoneyInput,
  posAvailable,
  productToForm,
  removePosLine,
  salesBarPercent,
  setPosLineQuantity,
  settingsToForm,
  validateCashClose,
  validateCashMovement,
  validateCashOpen,
  validateCategoryForm,
  validateInventoryAdjustment,
  validatePosCheckout,
  validateProductForm,
  validateSettingsForm,
  validateUserForm,
  validateUserUpdateForm,
  validateVariantForm,
  type PosLine,
} from './admin.ts';

const SAMPLE_SETTINGS = {
  storeName: 'BenaVente',
  currency: 'PEN' as const,
  exchangeRate: 3.75,
  taxRate: 18,
  shippingCost: 12,
  freeShippingThreshold: 150,
  lowStockThreshold: 3,
  storeEmail: 'hola@benavente.pe',
  storePhone: '+51 999 888 777',
  pickupAddress: 'Av. Larco 345, Miraflores, Lima',
  instagram: '@benavente.pe',
};

// ---------------------------------------------------------------------------
// Navegación y permisos
// ---------------------------------------------------------------------------

test('cada rol ve solo las secciones del panel que le corresponden', () => {
  assert.equal(ADMIN_NAV.length, 7);
  assert.deepEqual(
    adminNavFor('ADMIN').map((item) => item.section),
    ['dashboard', 'orders', 'pos', 'products', 'inventory', 'users', 'settings'],
  );
  assert.deepEqual(
    adminNavFor('CASHIER').map((item) => item.section),
    ['dashboard', 'orders', 'pos'],
  );
  assert.deepEqual(
    adminNavFor('WAREHOUSE').map((item) => item.section),
    ['dashboard', 'orders', 'inventory'],
  );
  assert.deepEqual(adminNavFor('CUSTOMER'), []);
  assert.equal(adminHomePath('CASHIER'), '/admin');
  assert.equal(adminHomePath('CUSTOMER'), '/admin');
});

test('control de acceso por ruta del panel según rol', () => {
  assert.equal(canAccessAdmin('ADMIN'), true);
  assert.equal(canAccessAdmin('CASHIER'), true);
  assert.equal(canAccessAdmin('WAREHOUSE'), true);
  assert.equal(canAccessAdmin('CUSTOMER'), false);

  assert.equal(canAccessAdminPath('ADMIN', '/admin'), true);
  assert.equal(canAccessAdminPath('ADMIN', '/admin/'), true);
  assert.equal(canAccessAdminPath('ADMIN', '/admin/productos'), true);
  assert.equal(canAccessAdminPath('ADMIN', '/admin/usuarios'), true);

  assert.equal(canAccessAdminPath('CASHIER', '/admin'), true);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/pos'), true);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/pedidos'), true);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/pedidos/abc123'), true);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/productos'), false);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/inventario'), false);
  assert.equal(canAccessAdminPath('CASHIER', '/admin/ajustes'), false);

  assert.equal(canAccessAdminPath('WAREHOUSE', '/admin/inventario'), true);
  assert.equal(canAccessAdminPath('WAREHOUSE', '/admin/pedidos/abc'), true);
  assert.equal(canAccessAdminPath('WAREHOUSE', '/admin/pos'), false);
  assert.equal(canAccessAdminPath('WAREHOUSE', '/admin/usuarios'), false);

  assert.equal(canAccessAdminPath('CUSTOMER', '/admin'), false);
  assert.equal(canAccessAdminPath('CUSTOMER', '/admin/pedidos'), false);

  assert.equal(adminSectionForPath('/admin/pedidos/abc123'), 'orders');
  assert.equal(adminSectionForPath('/admin/productos'), 'products');
  assert.equal(adminSectionForPath('/admin'), 'dashboard');
  assert.equal(adminSectionForPath('/admin/desconocido'), null);
});

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------

test('siguiente acción de cumplimiento según estado y tipo de entrega', () => {
  const paid = nextOrderAction('PAID', 'DELIVERY');
  assert.equal(paid?.status, 'PREPARING');
  assert.equal(paid?.requiresTracking, undefined);

  const preparingDelivery = nextOrderAction('PREPARING', 'DELIVERY');
  assert.equal(preparingDelivery?.status, 'SHIPPED');
  assert.equal(preparingDelivery?.requiresTracking, true);
  assert.equal(preparingDelivery?.trackingLabel, 'Código de seguimiento');

  const preparingPickup = nextOrderAction('PREPARING', 'PICKUP');
  assert.equal(preparingPickup?.status, 'SHIPPED');
  assert.equal(preparingPickup?.label, 'Marcar listo para recojo');
  assert.equal(preparingPickup?.trackingLabel, 'Código de recojo');

  assert.equal(nextOrderAction('SHIPPED', 'DELIVERY')?.status, 'DELIVERED');
  assert.equal(nextOrderAction('SHIPPED', 'PICKUP')?.label, 'Marcar recogido');
  assert.equal(nextOrderAction('DELIVERED', 'DELIVERY')?.status, 'COMPLETED');

  assert.equal(nextOrderAction('PENDING_PAYMENT', 'DELIVERY'), null);
  assert.equal(nextOrderAction('COMPLETED', 'DELIVERY'), null);
  assert.equal(nextOrderAction('CANCELLED', 'DELIVERY'), null);
});

test('el staff solo cancela pedidos antes de salir a ruta', () => {
  assert.equal(canStaffCancel('PENDING_PAYMENT'), true);
  assert.equal(canStaffCancel('PAID'), true);
  assert.equal(canStaffCancel('PREPARING'), true);
  assert.equal(canStaffCancel('SHIPPED'), false);
  assert.equal(canStaffCancel('DELIVERED'), false);
  assert.equal(canStaffCancel('COMPLETED'), false);
  assert.equal(canStaffCancel('CANCELLED'), false);
});

test('resumen de pedidos por estado conserva el orden del flujo', () => {
  const summary = orderStatusSummary({ PAID: 2, CANCELLED: 1, DESCONOCIDO: 9 });
  assert.equal(summary[0].status, 'PENDING_PAYMENT');
  assert.equal(summary.find((row) => row.status === 'PAID')?.count, 2);
  assert.equal(summary.find((row) => row.status === 'CANCELLED')?.count, 1);
  assert.equal(summary.reduce((total, row) => total + row.count, 0), 3);
});

// ---------------------------------------------------------------------------
// Inventario
// ---------------------------------------------------------------------------

test('etiquetas y tonos de movimientos de inventario', () => {
  assert.equal(inventoryMovementLabel('PURCHASE'), 'Compra');
  assert.equal(inventoryMovementLabel('SALE'), 'Venta');
  assert.equal(inventoryMovementLabel('RETURN'), 'Devolución');
  assert.equal(inventoryMovementLabel('OTRO'), 'OTRO');
  assert.equal(inventoryMovementTone('PURCHASE'), 'success');
  assert.equal(inventoryMovementTone('RETURN'), 'success');
  assert.equal(inventoryMovementTone('SALE'), 'info');
  assert.equal(inventoryMovementTone('RESERVATION'), 'warning');
  assert.equal(inventoryMovementTone('RELEASE'), 'neutral');
  assert.equal(ADJUSTMENT_TYPE_OPTIONS.length, 3);
});

test('validación de ajustes de inventario', () => {
  const purchase = validateInventoryAdjustment({ type: 'PURCHASE', quantity: '12', unitCost: '32.50' });
  assert.deepEqual(purchase.errors, {});
  assert.equal(purchase.quantity, 12);
  assert.equal(purchase.unitCost, 32.5);

  assert.ok(validateInventoryAdjustment({ type: 'PURCHASE', quantity: '-3', unitCost: '' }).errors.quantity);
  assert.ok(validateInventoryAdjustment({ type: 'PURCHASE', quantity: '0', unitCost: '' }).errors.quantity);
  assert.ok(validateInventoryAdjustment({ type: 'RETURN', quantity: '2.5', unitCost: '' }).errors.quantity);

  const negativeAdjust = validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '-4', unitCost: '' });
  assert.deepEqual(negativeAdjust.errors, {});
  assert.equal(negativeAdjust.quantity, -4);
  assert.equal(negativeAdjust.unitCost, undefined);

  assert.ok(validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '0', unitCost: '' }).errors.quantity);
  assert.ok(validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '1.2', unitCost: '' }).errors.quantity);
  assert.ok(validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '100000', unitCost: '' }).errors.quantity);
  assert.ok(validateInventoryAdjustment({ type: 'OTRO', quantity: '1', unitCost: '' }).errors.type);
  assert.ok(validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '1', unitCost: '-2' }).errors.unitCost);
  assert.ok(validateInventoryAdjustment({ type: 'ADJUSTMENT', quantity: '1', unitCost: 'abc' }).errors.unitCost);
});

test('parseo de montos de formulario a número y a céntimos', () => {
  assert.equal(parseMoneyInput('12'), 12);
  assert.equal(parseMoneyInput('12.5'), 12.5);
  assert.equal(parseMoneyInput('12,50'), 12.5);
  assert.equal(parseMoneyInput('-3.25'), -3.25);
  assert.equal(parseMoneyInput('12.555'), null);
  assert.equal(parseMoneyInput(''), null);
  assert.equal(parseMoneyInput('abc'), null);
  assert.equal(parseAmountToCents('79.90'), 7990);
  assert.equal(parseAmountToCents('0'), 0);
  assert.equal(parseAmountToCents('-1'), null);
});

// ---------------------------------------------------------------------------
// Caja
// ---------------------------------------------------------------------------

test('cálculo del efectivo esperado y cierre de caja', () => {
  assert.equal(cashMovementLabel('SALE'), 'Venta');
  assert.equal(cashMovementLabel('WITHDRAWAL'), 'Retiro');
  assert.equal(cashMovementIncoming('SALE'), true);
  assert.equal(cashMovementIncoming('DEPOSIT'), true);
  assert.equal(cashMovementIncoming('EXPENSE'), false);
  assert.equal(cashMovementSignedCents('SALE', 5000), 5000);
  assert.equal(cashMovementSignedCents('WITHDRAWAL', -5000), -5000);

  const expected = computeExpectedCashCents(15000, [
    { type: 'SALE', amountCents: 7990 },
    { type: 'WITHDRAWAL', amountCents: 2000 },
    { type: 'DEPOSIT', amountCents: 500 },
    { type: 'EXPENSE', amountCents: 990 },
  ]);
  assert.equal(expected, 15000 + 7990 - 2000 + 500 - 990);

  assert.deepEqual(computeCashCloseSummary(20000, null), {
    expectedCents: 20000,
    countedCents: null,
    differenceCents: null,
    label: 'Ingresa el efectivo contado',
  });
  assert.equal(computeCashCloseSummary(20000, 20000).label, 'La caja cuadra');
  assert.equal(computeCashCloseSummary(20000, 18500).label, 'Faltante');
  assert.equal(computeCashCloseSummary(20000, 18500).differenceCents, -1500);
  assert.equal(computeCashCloseSummary(20000, 21000).label, 'Sobrante');
  assert.equal(computeCashCloseSummary(20000, 21000).differenceCents, 1000);
});

test('validaciones de apertura, cierre y movimientos de caja', () => {
  assert.deepEqual(validateCashOpen('150'), { errors: {}, value: 150 });
  assert.deepEqual(validateCashOpen('0'), { errors: {}, value: 0 });
  assert.ok(validateCashOpen('').errors.openingAmount);
  assert.ok(validateCashOpen('-5').errors.openingAmount);
  assert.ok(validateCashOpen('10.999').errors.openingAmount);

  assert.deepEqual(validateCashClose('180.50'), { errors: {}, value: 180.5 });
  assert.ok(validateCashClose('abc').errors.countedCash);

  const movement = validateCashMovement({ type: 'DEPOSIT', amount: '50', description: 'Vuelto' });
  assert.deepEqual(movement.errors, {});
  assert.deepEqual(movement.value, { type: 'DEPOSIT', amount: 50, description: 'Vuelto' });

  assert.ok(validateCashMovement({ type: 'SALE', amount: '50', description: '' }).errors.type);
  assert.ok(validateCashMovement({ type: 'DEPOSIT', amount: '0', description: '' }).errors.amount);
  assert.ok(validateCashMovement({ type: 'DEPOSIT', amount: '20', description: 'x'.repeat(301) }).errors.description);
});

// ---------------------------------------------------------------------------
// POS
// ---------------------------------------------------------------------------

const POLO_LINE = {
  variantId: 'v-1',
  productId: 'p-1',
  productName: 'Polo Pima Cobalto',
  sku: 'POL-002-CO-M',
  color: 'Cobalto',
  size: 'M',
  unitPriceCents: 7990,
  stock: 2,
};

test('agregar, actualizar y quitar líneas del ticket POS respetando el stock', () => {
  assert.equal(posAvailable(-3), 0);
  assert.equal(posAvailable(4.9), 4);

  let lines: PosLine[] = [];
  lines = addPosLine(lines, POLO_LINE);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 1);

  lines = addPosLine(lines, POLO_LINE);
  assert.equal(lines[0].quantity, 2);

  lines = addPosLine(lines, POLO_LINE);
  assert.equal(lines[0].quantity, 2, 'no supera el stock disponible');

  lines = addPosLine(lines, { ...POLO_LINE, variantId: 'v-2', stock: 0 });
  assert.equal(lines.length, 1, 'ignora variantes agotadas');

  lines = setPosLineQuantity(lines, 'v-1', 1);
  assert.equal(lines[0].quantity, 1);
  lines = setPosLineQuantity(lines, 'v-1', 99);
  assert.equal(lines[0].quantity, 2);
  lines = setPosLineQuantity(lines, 'v-1', 0);
  assert.equal(lines[0].quantity, 1);

  lines = removePosLine(lines, 'v-1');
  assert.deepEqual(lines, []);
});

test('totales del ticket POS con IGV contenido y vuelto', () => {
  const totals = computePosTotals(
    [
      { unitPriceCents: 7990, quantity: 2 },
      { unitPriceCents: 6990, quantity: 1 },
    ],
    18,
  );
  assert.equal(totals.subtotalCents, 22970);
  assert.equal(totals.totalCents, 22970);
  assert.equal(totals.taxCents, Math.round(22970 - 22970 / 1.18));
  assert.equal(totals.units, 3);

  assert.deepEqual(computePosTotals([], 18), {
    subtotalCents: 0,
    taxCents: 0,
    totalCents: 0,
    units: 0,
  });

  assert.equal(computeChangeCents('CASH', 22970, 30000), 7030);
  assert.equal(computeChangeCents('CARD', 22970, 30000), 0);
  assert.equal(computeChangeCents('CASH', 22970, null), 0);
  assert.equal(computeChangeCents('CASH', 22970, 20000), 0);
});

test('validación de cobro en el POS', () => {
  const base = { lineCount: 1, method: 'CASH' as const, totalCents: 7990, amountReceivedCents: 10000, canSell: true };
  assert.equal(validatePosCheckout(base), null);
  assert.equal(validatePosCheckout({ ...base, method: 'CARD', amountReceivedCents: null }), null);
  assert.match(validatePosCheckout({ ...base, canSell: false }) ?? '', /Abre la caja/);
  assert.match(validatePosCheckout({ ...base, lineCount: 0 }) ?? '', /al menos un producto/);
  assert.match(validatePosCheckout({ ...base, amountReceivedCents: null }) ?? '', /efectivo recibido/);
  assert.match(validatePosCheckout({ ...base, amountReceivedCents: 5000 }) ?? '', /menor al total/);
});

// ---------------------------------------------------------------------------
// Formularios
// ---------------------------------------------------------------------------

test('validación del formulario de producto', () => {
  const empty = validateProductForm(emptyProductForm());
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.sku);
  assert.ok(empty.errors.categoryId);
  assert.ok(empty.errors.price);
  assert.equal(empty.payload, undefined);

  const valid = validateProductForm({
    ...emptyProductForm('18', '3'),
    name: '  Casaca Cortaviento Lima ',
    sku: ' cas-010 ',
    categoryId: 'cat-1',
    description: 'Casaca liviana.',
    price: '189.9',
    compareAtPrice: '219',
    cost: '80',
    imageUrl: '/images/products/casaca.webp',
    featured: true,
  });
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.payload?.name, 'Casaca Cortaviento Lima');
  assert.equal(valid.payload?.sku, 'CAS-010');
  assert.equal(valid.payload?.price, 189.9);
  assert.equal(valid.payload?.compareAtPrice, 219);
  assert.equal(valid.payload?.cost, 80);
  assert.equal(valid.payload?.taxRate, 18);
  assert.equal(valid.payload?.minStock, 3);
  assert.equal(valid.payload?.featured, true);
  assert.equal(valid.payload?.isActive, true);

  const noRef = validateProductForm({
    ...emptyProductForm(),
    name: 'Tote Lona',
    sku: 'ACC-02',
    categoryId: 'cat-1',
    price: '69.9',
  });
  assert.deepEqual(noRef.errors, {});
  assert.equal(noRef.payload?.compareAtPrice, undefined);
  assert.equal(noRef.payload?.cost, undefined);
  assert.equal(noRef.payload?.description, undefined);

  const bad = validateProductForm({
    ...emptyProductForm(),
    name: 'ab',
    sku: 'x',
    categoryId: 'cat-1',
    price: '0',
    taxRate: '150',
    minStock: '1.5',
    imageUrl: 'https://ejemplo.com/foto.jpg',
    compareAtPrice: '-1',
    cost: 'abc',
  });
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.sku);
  assert.ok(bad.errors.price);
  assert.ok(bad.errors.taxRate);
  assert.ok(bad.errors.minStock);
  assert.ok(bad.errors.compareAtPrice);
  assert.ok(bad.errors.cost);
  assert.equal(bad.errors.imageUrl, undefined, 'acepta URLs https');
});

test('producto a formulario convierte decimales a texto editable', () => {
  const form = productToForm({
    name: 'Polo Pima Cobalto',
    sku: 'POL-002',
    categoryId: 'cat-1',
    description: null,
    price: '79.9',
    compareAtPrice: null,
    cost: '32',
    taxRate: '18',
    minStock: 3,
    unit: 'UNIT',
    imageUrl: null,
    featured: false,
    isActive: true,
  });
  assert.equal(form.price, '79.9');
  assert.equal(form.compareAtPrice, '');
  assert.equal(form.cost, '32');
  assert.equal(form.description, '');
  assert.equal(form.imageUrl, '');
  assert.equal(form.isActive, true);
});

test('validación del formulario de variante', () => {
  const empty = validateVariantForm(emptyVariantForm(), { includeStock: true });
  assert.ok(empty.errors.size);
  assert.ok(empty.errors.color);

  const created = validateVariantForm(
    {
      size: 'M',
      color: 'Cobalto',
      colorHex: '#1f3cff',
      sku: ' pol-002-co-m ',
      stock: '12',
      minStock: '3',
      isActive: true,
    },
    { includeStock: true },
  );
  assert.deepEqual(created.errors, {});
  assert.equal(created.payload?.colorHex, '#1F3CFF');
  assert.equal(created.payload?.sku, 'POL-002-CO-M');
  assert.equal(created.payload?.stock, 12);
  assert.equal(created.payload?.minStock, 3);

  assert.equal('isActive' in (created.payload ?? {}), false, 'la creación no envía isActive');

  const edited = validateVariantForm(
    { size: 'M', color: 'Cobalto', colorHex: '', sku: '', stock: 'abc', minStock: '2', isActive: false },
    { includeStock: false },
  );
  assert.deepEqual(edited.errors, {});
  assert.equal('stock' in (edited.payload ?? {}), false, 'la edición no envía stock');
  assert.equal('colorHex' in (edited.payload ?? {}) && edited.payload?.colorHex, null);
  assert.equal(edited.payload?.isActive, false);

  const bad = validateVariantForm(
    { size: '', color: '', colorHex: 'azul', sku: 'x', stock: '-1', minStock: 'abc', isActive: true },
    { includeStock: true },
  );
  assert.ok(bad.errors.size);
  assert.ok(bad.errors.color);
  assert.ok(bad.errors.colorHex);
  assert.ok(bad.errors.sku);
  assert.ok(bad.errors.stock);
  assert.ok(bad.errors.minStock);
});

test('validación de categoría, ajustes y usuario', () => {
  assert.ok(validateCategoryForm({ name: 'a', description: '', isActive: true }).errors.name);
  assert.deepEqual(validateCategoryForm({ name: 'Polos', description: 'Algodón', isActive: true }).payload, {
    name: 'Polos',
    description: 'Algodón',
    isActive: true,
  });

  const form = settingsToForm(SAMPLE_SETTINGS);
  assert.equal(form.exchangeRate, '3.75');
  assert.equal(form.currency, 'PEN');
  const validSettings = validateSettingsForm(form);
  assert.deepEqual(validSettings.errors, {});
  assert.equal(validSettings.payload?.exchangeRate, 3.75);
  assert.equal(validSettings.payload?.lowStockThreshold, 3);

  const badSettings = validateSettingsForm({
    ...form,
    storeName: 'A',
    currency: 'EUR',
    exchangeRate: '0',
    taxRate: '200',
    shippingCost: '-1',
    lowStockThreshold: '2.5',
    storeEmail: 'correo',
  });
  assert.ok(badSettings.errors.storeName);
  assert.ok(badSettings.errors.currency);
  assert.ok(badSettings.errors.exchangeRate);
  assert.ok(badSettings.errors.taxRate);
  assert.ok(badSettings.errors.shippingCost);
  assert.ok(badSettings.errors.lowStockThreshold);
  assert.ok(badSettings.errors.storeEmail);

  const user = validateUserForm({
    ...emptyUserForm(),
    fullName: 'Diego Salazar',
    email: 'Vendedor@BenaVente.pe',
    phone: '+51 999 222 333',
    role: 'CASHIER',
    password: 'Vendedor123!',
  });
  assert.deepEqual(user.errors, {});
  assert.equal(user.payload?.email, 'vendedor@benavente.pe');
  assert.equal(user.payload?.phone, '+51999222333');
  assert.equal(user.payload?.role, 'CASHIER');

  const badUser = validateUserForm({
    ...emptyUserForm(),
    fullName: 'D',
    email: 'mal',
    phone: '123',
    role: 'ROOT',
    password: 'debil',
  });
  assert.ok(badUser.errors.fullName);
  assert.ok(badUser.errors.email);
  assert.ok(badUser.errors.phone);
  assert.ok(badUser.errors.role);
  assert.ok(badUser.errors.password);
});

test('edición de usuario: contraseña opcional y teléfono vacío se limpia', () => {
  const unchangedPassword = validateUserUpdateForm({
    fullName: 'Camila Rojas',
    email: 'Almacen@BenaVente.pe',
    phone: '',
    role: 'WAREHOUSE',
    password: '',
    isActive: false,
  });
  assert.deepEqual(unchangedPassword.errors, {});
  assert.equal(unchangedPassword.payload?.email, 'almacen@benavente.pe');
  assert.equal(unchangedPassword.payload?.phone, null);
  assert.equal(unchangedPassword.payload?.isActive, false);
  assert.equal('password' in (unchangedPassword.payload ?? {}), false);

  const withPassword = validateUserUpdateForm({
    fullName: 'Camila Rojas',
    email: 'almacen@benavente.pe',
    phone: '+51 999 333 444',
    role: 'ADMIN',
    password: 'NuevaClave123',
    isActive: true,
  });
  assert.deepEqual(withPassword.errors, {});
  assert.equal(withPassword.payload?.phone, '+51999333444');
  assert.equal(withPassword.payload?.password, 'NuevaClave123');

  const bad = validateUserUpdateForm({
    fullName: 'C',
    email: 'no-es-correo',
    phone: '123',
    role: 'ROOT',
    password: 'debil',
    isActive: true,
  });
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.role);
  assert.ok(bad.errors.password);
});

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

test('etiquetas y escala de la gráfica de ventas', () => {
  assert.equal(formatShortDay('2026-12-28'), 'lun 28');
  assert.equal(formatShortDay('2026-12-29'), 'mar 29');
  assert.equal(formatShortDay('otro'), 'otro');

  const days = [{ revenuePEN: 0 }, { revenuePEN: 159.8 }, { revenuePEN: 80 }];
  assert.equal(maxSalesRevenue(days), 159.8);
  assert.equal(maxSalesRevenue([]), 0);
  assert.equal(salesBarPercent(159.8, 159.8), 100);
  assert.equal(salesBarPercent(80, 160), 50);
  assert.equal(salesBarPercent(0.01, 160), 4);
  assert.equal(salesBarPercent(0, 160), 0);
  assert.equal(salesBarPercent(10, 0), 0);
});
