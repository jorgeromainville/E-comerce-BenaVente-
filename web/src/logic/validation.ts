import type { DeliveryType } from './cart.ts';

export type FieldErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Deja el teléfono listo para la API: conserva el + inicial y solo dígitos. */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export function isValidInternationalPhone(value: string): boolean {
  return PHONE_PATTERN.test(normalizePhone(value));
}

export function isValidPassword(value: string): boolean {
  return (
    value.length >= 8 &&
    value.length <= 72 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /\d/.test(value)
  );
}

export interface LoginFormValues {
  email: string;
  password: string;
}

export function validateLoginForm(values: LoginFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.email.trim()) {
    errors.email = 'Ingresa tu correo electrónico.';
  } else if (!isValidEmail(values.email)) {
    errors.email = 'El correo no tiene un formato válido.';
  }
  if (!values.password) {
    errors.password = 'Ingresa tu contraseña.';
  }
  return errors;
}

export interface RegisterFormValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export function validateRegisterForm(values: RegisterFormValues): FieldErrors {
  const errors: FieldErrors = {};

  const fullName = values.fullName.trim();
  if (fullName.length < 3) {
    errors.fullName = 'Escribe tu nombre completo (mínimo 3 caracteres).';
  } else if (fullName.length > 120) {
    errors.fullName = 'El nombre no puede superar los 120 caracteres.';
  }

  if (!values.email.trim()) {
    errors.email = 'Ingresa tu correo electrónico.';
  } else if (!isValidEmail(values.email)) {
    errors.email = 'El correo no tiene un formato válido.';
  }

  if (values.phone.trim() && !isValidInternationalPhone(values.phone)) {
    errors.phone = 'Usa el formato internacional, por ejemplo +51999444555.';
  }

  if (!values.password) {
    errors.password = 'Crea una contraseña.';
  } else if (!isValidPassword(values.password)) {
    errors.password =
      'Usa entre 8 y 72 caracteres con al menos una mayúscula, una minúscula y un número.';
  }

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }

  return errors;
}

export interface AddressFormValues {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  district: string;
  city: string;
  region: string;
  reference: string;
  isDefault: boolean;
}

export function validateAddressForm(values: AddressFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const recipientName = values.recipientName.trim();
  const phone = values.phone.trim();
  const line1 = values.line1.trim();
  const city = values.city.trim();

  if (values.label.trim().length > 40) {
    errors.label = 'La etiqueta no puede superar los 40 caracteres.';
  }
  if (recipientName.length < 3) {
    errors.recipientName = 'Indica quién recibe (mínimo 3 caracteres).';
  } else if (recipientName.length > 120) {
    errors.recipientName = 'El nombre no puede superar los 120 caracteres.';
  }
  if (phone.length < 6) {
    errors.phone = 'Ingresa un teléfono de contacto válido.';
  } else if (phone.length > 30) {
    errors.phone = 'El teléfono no puede superar los 30 caracteres.';
  }
  if (line1.length < 3) {
    errors.line1 = 'Ingresa la dirección (avenida, calle y número).';
  } else if (line1.length > 200) {
    errors.line1 = 'La dirección no puede superar los 200 caracteres.';
  }
  if (values.line2.trim().length > 200) {
    errors.line2 = 'El complemento no puede superar los 200 caracteres.';
  }
  if (values.district.trim().length > 80) {
    errors.district = 'El distrito no puede superar los 80 caracteres.';
  }
  if (city.length < 2) {
    errors.city = 'Ingresa la ciudad.';
  } else if (city.length > 80) {
    errors.city = 'La ciudad no puede superar los 80 caracteres.';
  }
  if (values.region.trim().length > 80) {
    errors.region = 'La región no puede superar los 80 caracteres.';
  }
  if (values.reference.trim().length > 200) {
    errors.reference = 'La referencia no puede superar los 200 caracteres.';
  }

  return errors;
}

export interface CheckoutFormValues {
  deliveryType: DeliveryType;
  addressId: string;
  contactPhone: string;
  notes: string;
}

export function validateCheckoutForm(values: CheckoutFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (values.deliveryType === 'DELIVERY' && !values.addressId) {
    errors.addressId = 'Elige o agrega una dirección de entrega.';
  }
  const phone = values.contactPhone.trim();
  if (phone && (phone.length < 6 || phone.length > 30)) {
    errors.contactPhone = 'El teléfono debe tener entre 6 y 30 caracteres.';
  }
  if (values.notes.trim().length > 300) {
    errors.notes = 'Las notas no pueden superar los 300 caracteres.';
  }
  return errors;
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Solo permite rutas internas como destino tras iniciar sesión.
 * Evita redirecciones abiertas hacia otros dominios.
 */
export function sanitizeRedirect(
  value: string | null | undefined,
  fallback = '/cuenta',
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }
  return trimmed;
}
