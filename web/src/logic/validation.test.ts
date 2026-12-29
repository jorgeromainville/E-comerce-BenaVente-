import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasErrors,
  isValidEmail,
  isValidInternationalPhone,
  isValidPassword,
  normalizePhone,
  sanitizeRedirect,
  validateAddressForm,
  validateCheckoutForm,
  validateLoginForm,
  validateRegisterForm,
} from './validation.ts';

test('email y teléfono internacional', () => {
  assert.equal(isValidEmail('cliente@benavente.pe'), true);
  assert.equal(isValidEmail('cliente@'), false);
  assert.equal(normalizePhone('+51 999-444-555'), '+51999444555');
  assert.equal(isValidInternationalPhone('+51 999 444 555'), true);
  assert.equal(isValidInternationalPhone('999444555'), false);
});

test('contraseña: mínimo 8, mayúscula, minúscula y número', () => {
  assert.equal(isValidPassword('Cliente123!'), true);
  assert.equal(isValidPassword('cliente123'), false);
  assert.equal(isValidPassword('Cliente'), false);
  assert.equal(isValidPassword('C1a'), false);
});

test('login requiere correo válido y contraseña', () => {
  const errors = validateLoginForm({ email: 'mal', password: '' });
  assert.equal(errors.email, 'El correo no tiene un formato válido.');
  assert.equal(errors.password, 'Ingresa tu contraseña.');
  assert.equal(hasErrors(validateLoginForm({ email: 'a@b.pe', password: 'x' })), false);
});

test('registro valida nombre, teléfono opcional y confirmación', () => {
  const ok = validateRegisterForm({
    fullName: 'María López',
    email: 'maria@correo.com',
    phone: '+51 999 444 555',
    password: 'Cliente123!',
    confirmPassword: 'Cliente123!',
  });
  assert.deepEqual(ok, {});

  const bad = validateRegisterForm({
    fullName: 'Ma',
    email: 'mal',
    phone: '999444555',
    password: 'debil',
    confirmPassword: 'otra',
  });
  assert.ok(bad.fullName);
  assert.ok(bad.email);
  assert.ok(bad.phone);
  assert.ok(bad.password);
  assert.equal(bad.confirmPassword, 'Las contraseñas no coinciden.');
});

test('dirección valida campos obligatorios y longitudes', () => {
  const ok = validateAddressForm({
    label: 'Casa',
    recipientName: 'Lucía Fernández',
    phone: '+51999444555',
    line1: 'Av. José Pardo 410',
    line2: '',
    district: 'Miraflores',
    city: 'Lima',
    region: 'Lima',
    reference: '',
    isDefault: true,
  });
  assert.deepEqual(ok, {});

  const bad = validateAddressForm({
    label: '',
    recipientName: '',
    phone: '123',
    line1: '',
    line2: '',
    district: '',
    city: 'L',
    region: '',
    reference: '',
    isDefault: false,
  });
  assert.ok(bad.recipientName);
  assert.ok(bad.phone);
  assert.ok(bad.line1);
  assert.ok(bad.city);
});

test('sanitizeRedirect solo acepta rutas internas', () => {
  assert.equal(sanitizeRedirect('/checkout'), '/checkout');
  assert.equal(sanitizeRedirect('/cuenta/pedidos?page=2'), '/cuenta/pedidos?page=2');
  assert.equal(sanitizeRedirect(null), '/cuenta');
  assert.equal(sanitizeRedirect(''), '/cuenta');
  assert.equal(sanitizeRedirect('https://otro-sitio.com'), '/cuenta');
  assert.equal(sanitizeRedirect('//otro-sitio.com'), '/cuenta');
  assert.equal(sanitizeRedirect('/\\otro-sitio.com'), '/cuenta');
  assert.equal(sanitizeRedirect('checkout'), '/cuenta');
  assert.equal(sanitizeRedirect('mal', '/tienda'), '/tienda');
});

test('checkout exige dirección solo si es delivery', () => {
  const delivery = validateCheckoutForm({
    deliveryType: 'DELIVERY',
    addressId: '',
    contactPhone: '',
    notes: '',
  });
  assert.ok(delivery.addressId);

  const pickup = validateCheckoutForm({
    deliveryType: 'PICKUP',
    addressId: '',
    contactPhone: '+51999444555',
    notes: 'Recojo por la tarde',
  });
  assert.deepEqual(pickup, {});

  const badPhone = validateCheckoutForm({
    deliveryType: 'PICKUP',
    addressId: '',
    contactPhone: '123',
    notes: '',
  });
  assert.ok(badPhone.contactPhone);
});
