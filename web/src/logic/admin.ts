import { containedTaxCents } from './money.ts';
import type { Currency } from './money.ts';
import { ORDER_STATUS_LABELS, countUnits, isStaffRole } from './order.ts';
import type { Role, SaleStatus } from './order.ts';
import type { StoreSettings } from '../lib/types';
import {
  isValidEmail,
  isValidInternationalPhone,
  isValidPassword,
  normalizePhone,
  type FieldErrors,
} from './validation.ts';

export type InventoryMovementType =
  | 'PURCHASE'
  | 'SALE'
  | 'RETURN'
  | 'ADJUSTMENT'
  | 'RESERVATION'
  | 'RELEASE';

export type AdjustableMovementType = 'PURCHASE' | 'ADJUSTMENT' | 'RETURN';
export type CashMovementType = 'SALE' | 'DEPOSIT' | 'WITHDRAWAL' | 'EXPENSE' | 'REFUND';
export type ManualCashMovementType = 'DEPOSIT' | 'WITHDRAWAL' | 'EXPENSE';
export type PosPaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';

// ---------------------------------------------------------------------------
// Navegación y permisos del panel
// ---------------------------------------------------------------------------

export type AdminSection =
  | 'dashboard'
  | 'orders'
  | 'pos'
  | 'products'
  | 'inventory'
  | 'users'
  | 'settings';

export type AdminIconName = 'grid' | 'package' | 'store' | 'tag' | 'box' | 'users' | 'settings';

export interface AdminNavItem {
  section: AdminSection;
  to: string;
  label: string;
  icon: AdminIconName;
  roles: Role[];
  end?: boolean;
}

export const ADMIN_NAV: readonly AdminNavItem[] = [
  {
    section: 'dashboard',
    to: '/admin',
    label: 'Resumen',
    icon: 'grid',
    roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'],
    end: true,
  },
  {
    section: 'orders',
    to: '/admin/pedidos',
    label: 'Pedidos',
    icon: 'package',
    roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'],
  },
  {
    section: 'pos',
    to: '/admin/pos',
    label: 'Punto de venta',
    icon: 'store',
    roles: ['ADMIN', 'CASHIER'],
  },
  {
    section: 'products',
    to: '/admin/productos',
    label: 'Productos',
    icon: 'tag',
    roles: ['ADMIN'],
  },
  {
    section: 'inventory',
    to: '/admin/inventario',
    label: 'Inventario',
    icon: 'box',
    roles: ['ADMIN', 'WAREHOUSE'],
  },
  {
    section: 'users',
    to: '/admin/usuarios',
    label: 'Usuarios',
    icon: 'users',
    roles: ['ADMIN'],
  },
  {
    section: 'settings',
    to: '/admin/ajustes',
    label: 'Ajustes',
    icon: 'settings',
    roles: ['ADMIN'],
  },
];

export function canAccessAdmin(role: string): boolean {
  return isStaffRole(role);
}

export function adminNavFor(role: string): AdminNavItem[] {
  return ADMIN_NAV.filter((item) => item.roles.includes(role as Role));
}

export function adminHomePath(role: string): string {
  return adminNavFor(role)[0]?.to ?? '/admin';
}

function normalizeAdminPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/admin';
}

function navItemMatches(item: AdminNavItem, path: string): boolean {
  if (item.end) return path === item.to;
  return path === item.to || path.startsWith(`${item.to}/`);
}

export function canAccessAdminPath(role: string, pathname: string): boolean {
  const items = adminNavFor(role);
  if (items.length === 0) return false;
  const path = normalizeAdminPath(pathname);
  return items.some((item) => navItemMatches(item, path));
}

export function adminSectionForPath(pathname: string): AdminSection | null {
  const path = normalizeAdminPath(pathname);
  const section = ADMIN_NAV.find((item) => navItemMatches(item, path));
  return section?.section ?? null;
}

// ---------------------------------------------------------------------------
// Pedidos: acciones de cumplimiento y cancelación
// ---------------------------------------------------------------------------

export interface OrderAction {
  status: SaleStatus;
  label: string;
  requiresTracking?: boolean;
  trackingLabel?: string;
  trackingPlaceholder?: string;
  successMessage: string;
}

/** Siguiente paso de cumplimiento permitido por la API (o null si no hay). */
export function nextOrderAction(status: string, deliveryType: string): OrderAction | null {
  const pickup = deliveryType === 'PICKUP';
  switch (status) {
    case 'PAID':
      return {
        status: 'PREPARING',
        label: 'Iniciar preparación',
        successMessage: 'El pedido pasó a preparación.',
      };
    case 'PREPARING':
      return pickup
        ? {
            status: 'SHIPPED',
            label: 'Marcar listo para recojo',
            requiresTracking: true,
            trackingLabel: 'Código de recojo',
            trackingPlaceholder: 'Ej. ORD-XXXXXX-000',
            successMessage: 'El pedido está listo para recojo.',
          }
        : {
            status: 'SHIPPED',
            label: 'Marcar en camino',
            requiresTracking: true,
            trackingLabel: 'Código de seguimiento',
            trackingPlaceholder: 'Ej. OLVA-123456',
            successMessage: 'El pedido salió a ruta.',
          };
    case 'SHIPPED':
      return {
        status: 'DELIVERED',
        label: pickup ? 'Marcar recogido' : 'Marcar entregado',
        successMessage: pickup ? 'El pedido fue recogido.' : 'El pedido fue entregado.',
      };
    case 'DELIVERED':
      return {
        status: 'COMPLETED',
        label: 'Completar pedido',
        successMessage: 'El pedido se completó.',
      };
    default:
      return null;
  }
}

export const STAFF_CANCELLABLE_STATUSES: readonly SaleStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
];

export function canStaffCancel(status: string): boolean {
  return (STAFF_CANCELLABLE_STATUSES as readonly string[]).includes(status);
}

export function isOnlineOrder(order: { channel: string } | null | undefined): boolean {
  return order?.channel === 'ONLINE';
}

/** Estados de pedidos con su conteo, en el orden del flujo. */
export function orderStatusSummary(
  ordersByStatus: Record<string, number>,
): Array<{ status: SaleStatus; count: number }> {
  const statuses = Object.keys(ORDER_STATUS_LABELS) as SaleStatus[];
  return statuses.map((status) => ({
    status,
    count: Number(ordersByStatus[status] ?? 0),
  }));
}

// ---------------------------------------------------------------------------
// Inventario
// ---------------------------------------------------------------------------

export const INVENTORY_MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  PURCHASE: 'Compra',
  SALE: 'Venta',
  RETURN: 'Devolución',
  ADJUSTMENT: 'Ajuste',
  RESERVATION: 'Reserva',
  RELEASE: 'Liberación',
};

export type SimpleTone = 'success' | 'danger' | 'info' | 'neutral' | 'warning';

export function inventoryMovementLabel(type: string): string {
  return INVENTORY_MOVEMENT_LABELS[type as InventoryMovementType] ?? type;
}

export function inventoryMovementTone(type: string): SimpleTone {
  switch (type) {
    case 'PURCHASE':
    case 'RETURN':
      return 'success';
    case 'SALE':
      return 'info';
    case 'RESERVATION':
      return 'warning';
    case 'ADJUSTMENT':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export const ADJUSTMENT_TYPE_OPTIONS: ReadonlyArray<{
  value: AdjustableMovementType;
  label: string;
  hint: string;
}> = [
  {
    value: 'PURCHASE',
    label: 'Compra',
    hint: 'Ingresa stock por compra a proveedor (cantidad positiva).',
  },
  {
    value: 'RETURN',
    label: 'Devolución',
    hint: 'Ingresa stock devuelto por un cliente (cantidad positiva).',
  },
  {
    value: 'ADJUSTMENT',
    label: 'Ajuste de inventario',
    hint: 'Corrige el stock: positivo suma, negativo resta.',
  },
];

const DECIMAL_INPUT = /^-?\d+(\.\d{1,2})?$/;

/** Convierte un texto de formulario a número decimal (máx. 2 decimales). */
export function parseMoneyInput(value: string): number | null {
  const text = value.trim().replace(',', '.');
  if (!text || !DECIMAL_INPUT.test(text)) return null;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : null;
}

/** Convierte un texto de monto no negativo a céntimos enteros. */
export function parseAmountToCents(value: string): number | null {
  const numeric = parseMoneyInput(value);
  if (numeric === null || numeric < 0) return null;
  return Math.round((numeric + Number.EPSILON) * 100);
}

export interface InventoryAdjustmentInput {
  type: string;
  quantity: string;
  unitCost: string;
}

export interface InventoryAdjustmentResult {
  errors: FieldErrors;
  quantity?: number;
  unitCost?: number;
}

export function validateInventoryAdjustment(
  input: InventoryAdjustmentInput,
): InventoryAdjustmentResult {
  const errors: FieldErrors = {};
  const type = input.type as AdjustableMovementType;

  if (type !== 'PURCHASE' && type !== 'RETURN' && type !== 'ADJUSTMENT') {
    errors.type = 'Elige un tipo de movimiento válido.';
  }

  const quantityText = input.quantity.trim();
  const quantity = Number(quantityText.replace(',', '.'));
  if (!quantityText) {
    errors.quantity = 'Indica la cantidad.';
  } else if (!Number.isInteger(quantity)) {
    errors.quantity = 'La cantidad debe ser un número entero.';
  } else if (type === 'ADJUSTMENT' && quantity === 0) {
    errors.quantity = 'El ajuste no puede ser cero.';
  } else if ((type === 'PURCHASE' || type === 'RETURN') && quantity <= 0) {
    errors.quantity = 'La cantidad debe ser mayor a cero.';
  } else if (Math.abs(quantity) > 99999) {
    errors.quantity = 'La cantidad máxima es 99 999.';
  }

  let unitCost: number | undefined;
  const costText = input.unitCost.trim();
  if (costText) {
    const parsed = parseMoneyInput(costText);
    if (parsed === null || parsed < 0 || parsed > 9_999_999.99) {
      errors.unitCost = 'Ingresa un costo válido entre 0 y 9 999 999.99.';
    } else {
      unitCost = parsed;
    }
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, quantity, unitCost };
}

// ---------------------------------------------------------------------------
// Caja (POS)
// ---------------------------------------------------------------------------

export const CASH_MOVEMENT_LABELS: Record<CashMovementType, string> = {
  SALE: 'Venta',
  DEPOSIT: 'Depósito',
  WITHDRAWAL: 'Retiro',
  EXPENSE: 'Gasto',
  REFUND: 'Reembolso',
};

export function cashMovementLabel(type: string): string {
  return CASH_MOVEMENT_LABELS[type as CashMovementType] ?? type;
}

export function cashMovementIncoming(type: string): boolean {
  return type === 'SALE' || type === 'DEPOSIT';
}

export const MANUAL_CASH_MOVEMENT_OPTIONS: ReadonlyArray<{
  value: ManualCashMovementType;
  label: string;
}> = [
  { value: 'DEPOSIT', label: 'Depósito (ingresa efectivo)' },
  { value: 'WITHDRAWAL', label: 'Retiro (saca efectivo)' },
  { value: 'EXPENSE', label: 'Gasto (paga con caja)' },
];

export function cashMovementSignedCents(type: string, amountCents: number): number {
  const absolute = Math.abs(Math.round(amountCents));
  return cashMovementIncoming(type) ? absolute : -absolute;
}

export function computeExpectedCashCents(
  openingCents: number,
  movements: ReadonlyArray<{ type: string; amountCents: number }>,
): number {
  return movements.reduce(
    (total, movement) => total + cashMovementSignedCents(movement.type, movement.amountCents),
    Math.round(openingCents),
  );
}

export interface CashCloseSummary {
  expectedCents: number;
  countedCents: number | null;
  differenceCents: number | null;
  label: string;
}

export function computeCashCloseSummary(
  expectedCents: number,
  countedCents: number | null,
): CashCloseSummary {
  if (countedCents === null || !Number.isFinite(countedCents)) {
    return { expectedCents, countedCents: null, differenceCents: null, label: 'Ingresa el efectivo contado' };
  }
  const differenceCents = Math.round(countedCents) - Math.round(expectedCents);
  let label = 'La caja cuadra';
  if (differenceCents < 0) label = 'Faltante';
  if (differenceCents > 0) label = 'Sobrante';
  return { expectedCents, countedCents: Math.round(countedCents), differenceCents, label };
}

export function validateCashOpen(openingAmount: string): { errors: FieldErrors; value?: number } {
  const parsed = parseMoneyInput(openingAmount);
  if (parsed === null || parsed < 0 || parsed > 9_999_999.99) {
    return { errors: { openingAmount: 'Ingresa un fondo inicial válido (0 a 9 999 999.99).' } };
  }
  return { errors: {}, value: parsed };
}

export function validateCashClose(countedCash: string): { errors: FieldErrors; value?: number } {
  const parsed = parseMoneyInput(countedCash);
  if (parsed === null || parsed < 0 || parsed > 9_999_999.99) {
    return { errors: { countedCash: 'Ingresa el efectivo contado (0 a 9 999 999.99).' } };
  }
  return { errors: {}, value: parsed };
}

export interface CashMovementFormInput {
  type: string;
  amount: string;
  description: string;
}

export function validateCashMovement(input: CashMovementFormInput): {
  errors: FieldErrors;
  value?: { type: ManualCashMovementType; amount: number; description?: string };
} {
  const errors: FieldErrors = {};
  const validTypes: ManualCashMovementType[] = ['DEPOSIT', 'WITHDRAWAL', 'EXPENSE'];
  const type = input.type as ManualCashMovementType;

  if (!validTypes.includes(type)) {
    errors.type = 'Elige un tipo de movimiento.';
  }

  const amount = parseMoneyInput(input.amount);
  if (amount === null || amount <= 0 || amount > 9_999_999.99) {
    errors.amount = 'Ingresa un monto mayor a cero (máx. 9 999 999.99).';
  }

  if (input.description.trim().length > 300) {
    errors.description = 'La descripción admite hasta 300 caracteres.';
  }

  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    value: {
      type,
      amount: amount as number,
      description: input.description.trim() || undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// Punto de venta (POS)
// ---------------------------------------------------------------------------

export interface PosLine {
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  color: string;
  size: string;
  unitPriceCents: number;
  /** Unidades disponibles (stock menos reservado). */
  stock: number;
  quantity: number;
}

export interface PosTotals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  units: number;
}

export function posAvailable(stock: number): number {
  return Number.isFinite(stock) && stock > 0 ? Math.trunc(stock) : 0;
}

export function addPosLine(
  lines: readonly PosLine[],
  item: Omit<PosLine, 'quantity'>,
  quantity = 1,
): PosLine[] {
  const max = posAvailable(item.stock);
  const requested = Math.trunc(quantity);
  if (max <= 0 || requested <= 0) return [...lines];

  const existing = lines.find((line) => line.variantId === item.variantId);
  if (existing) {
    const nextQuantity = Math.min(max, existing.quantity + requested);
    if (nextQuantity === existing.quantity) return [...lines];
    return lines.map((line) =>
      line.variantId === item.variantId
        ? { ...line, stock: max, unitPriceCents: item.unitPriceCents, quantity: nextQuantity }
        : line,
    );
  }

  return [...lines, { ...item, quantity: Math.min(max, requested) }];
}

export function setPosLineQuantity(
  lines: readonly PosLine[],
  variantId: string,
  quantity: number,
): PosLine[] {
  return lines.map((line) => {
    if (line.variantId !== variantId) return line;
    const max = Math.max(1, posAvailable(line.stock));
    const next = Math.max(1, Math.min(max, Math.trunc(quantity)));
    return next === line.quantity ? line : { ...line, quantity: next };
  });
}

export function removePosLine(lines: readonly PosLine[], variantId: string): PosLine[] {
  return lines.filter((line) => line.variantId !== variantId);
}

export function computePosTotals(
  lines: ReadonlyArray<{ unitPriceCents: number; quantity: number }>,
  taxRatePercent: number,
): PosTotals {
  const subtotalCents = lines.reduce(
    (total, line) =>
      total + Math.round(line.unitPriceCents) * Math.max(0, Math.trunc(line.quantity)),
    0,
  );
  return {
    subtotalCents,
    taxCents: containedTaxCents(subtotalCents, taxRatePercent),
    totalCents: subtotalCents,
    units: countUnits(lines),
  };
}

export function computeChangeCents(
  method: PosPaymentMethod,
  totalCents: number,
  amountReceivedCents: number | null,
): number {
  if (method !== 'CASH' || amountReceivedCents === null) return 0;
  return Math.max(0, Math.round(amountReceivedCents) - Math.round(totalCents));
}

export interface PosCheckoutInput {
  lineCount: number;
  method: PosPaymentMethod;
  totalCents: number;
  amountReceivedCents: number | null;
  canSell: boolean;
}

export function validatePosCheckout(input: PosCheckoutInput): string | null {
  if (!input.canSell) return 'Abre la caja del terminal para registrar ventas.';
  if (input.lineCount <= 0) return 'Agrega al menos un producto al ticket.';
  if (input.totalCents <= 0) return 'El total de la venta debe ser mayor a cero.';
  if (input.method === 'CASH') {
    if (input.amountReceivedCents === null) return 'Ingresa el efectivo recibido.';
    if (input.amountReceivedCents < input.totalCents) {
      return 'El efectivo recibido es menor al total de la venta.';
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Formularios del panel: productos, variantes, categorías, usuarios y ajustes
// ---------------------------------------------------------------------------

export const PRODUCT_UNIT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'UNIT', label: 'Unidad' },
  { value: 'PACK', label: 'Paquete' },
  { value: 'KG', label: 'Kilogramo' },
];

export interface ProductFormValues {
  name: string;
  sku: string;
  categoryId: string;
  description: string;
  price: string;
  compareAtPrice: string;
  cost: string;
  taxRate: string;
  minStock: string;
  unit: string;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
}

export function emptyProductForm(taxRate = '18', minStock = '3'): ProductFormValues {
  return {
    name: '',
    sku: '',
    categoryId: '',
    description: '',
    price: '',
    compareAtPrice: '',
    cost: '',
    taxRate,
    minStock,
    unit: 'UNIT',
    imageUrl: '',
    featured: false,
    isActive: true,
  };
}

export interface ProductFormPayload {
  name: string;
  sku: string;
  categoryId: string;
  description?: string;
  price: number;
  compareAtPrice?: number | null;
  cost?: number;
  taxRate: number;
  minStock: number;
  unit: string;
  imageUrl?: string;
  featured: boolean;
  isActive: boolean;
}

function parseNonNegativeInt(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d+$/.test(text)) return null;
  const numeric = Number(text);
  return Number.isSafeInteger(numeric) ? numeric : null;
}

export function validateProductForm(values: ProductFormValues): {
  errors: FieldErrors;
  payload?: ProductFormPayload;
} {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (name.length < 3) errors.name = 'El nombre debe tener al menos 3 caracteres.';
  else if (name.length > 160) errors.name = 'El nombre admite hasta 160 caracteres.';

  const sku = values.sku.trim().toUpperCase();
  if (sku.length < 2) errors.sku = 'El SKU debe tener al menos 2 caracteres.';
  else if (sku.length > 50) errors.sku = 'El SKU admite hasta 50 caracteres.';

  if (!values.categoryId) errors.categoryId = 'Elige una categoría.';

  if (values.description.trim().length > 1200) {
    errors.description = 'La descripción admite hasta 1200 caracteres.';
  }

  const price = parseMoneyInput(values.price);
  if (price === null || price <= 0 || price > 9_999_999.99) {
    errors.price = 'Ingresa un precio mayor a cero (máx. 9 999 999.99).';
  }

  let compareAtPrice: number | null | undefined;
  if (values.compareAtPrice.trim()) {
    const parsed = parseMoneyInput(values.compareAtPrice);
    if (parsed === null || parsed < 0 || parsed > 9_999_999.99) {
      errors.compareAtPrice = 'Ingresa un precio de referencia válido.';
    } else {
      compareAtPrice = parsed;
    }
  }

  let cost: number | undefined;
  if (values.cost.trim()) {
    const parsed = parseMoneyInput(values.cost);
    if (parsed === null || parsed < 0 || parsed > 9_999_999.99) {
      errors.cost = 'Ingresa un costo válido.';
    } else {
      cost = parsed;
    }
  }

  const taxRate = parseMoneyInput(values.taxRate);
  if (taxRate === null || taxRate < 0 || taxRate > 100) {
    errors.taxRate = 'El IGV debe estar entre 0 y 100.';
  }

  const minStock = values.minStock.trim() ? parseNonNegativeInt(values.minStock) : 0;
  if (minStock === null || minStock > 99999) {
    errors.minStock = 'Ingresa un stock mínimo entero (0 a 99 999).';
  }

  const imageUrl = values.imageUrl.trim();
  if (
    imageUrl &&
    (imageUrl.length > 500 || !(imageUrl.startsWith('/') || imageUrl.startsWith('https://')))
  ) {
    errors.imageUrl = 'Usa una ruta local (/images/...) o una URL https://.';
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    payload: {
      name,
      sku,
      categoryId: values.categoryId,
      description: values.description.trim() || undefined,
      price: price as number,
      compareAtPrice,
      cost,
      taxRate: taxRate as number,
      minStock: minStock as number,
      unit: values.unit.trim() || 'UNIT',
      imageUrl: imageUrl || undefined,
      featured: values.featured,
      isActive: values.isActive,
    },
  };
}

export function productToForm(product: {
  name: string;
  sku: string;
  categoryId: string;
  description: string | null;
  price: string | number;
  compareAtPrice: string | number | null;
  cost?: string | number | null;
  taxRate: string | number;
  minStock: number;
  unit: string;
  imageUrl: string | null;
  featured: boolean;
  isActive: boolean;
}): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    categoryId: product.categoryId,
    description: product.description ?? '',
    price: String(product.price ?? ''),
    compareAtPrice: product.compareAtPrice != null ? String(product.compareAtPrice) : '',
    cost: product.cost != null ? String(product.cost) : '',
    taxRate: String(product.taxRate ?? '18'),
    minStock: String(product.minStock ?? 0),
    unit: product.unit || 'UNIT',
    imageUrl: product.imageUrl ?? '',
    featured: Boolean(product.featured),
    isActive: Boolean(product.isActive),
  };
}

export interface VariantFormValues {
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  stock: string;
  minStock: string;
  isActive: boolean;
}

export function emptyVariantForm(defaultMinStock = '3'): VariantFormValues {
  return {
    size: '',
    color: '',
    colorHex: '',
    sku: '',
    stock: '0',
    minStock: defaultMinStock,
    isActive: true,
  };
}

/** Payload de creación de variante (la API no acepta isActive en POST). */
export interface VariantCreatePayload {
  size: string;
  color: string;
  colorHex?: string;
  sku?: string;
  stock?: number;
  minStock?: number;
}

/** Payload de edición de variante (la API no permite cambiar stock por PATCH). */
export interface VariantUpdatePayload {
  size: string;
  color: string;
  colorHex: string | null;
  sku?: string;
  minStock?: number;
  isActive?: boolean;
}

export type VariantFormValuesPayload = VariantCreatePayload | VariantUpdatePayload;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function validateVariantForm(
  values: VariantFormValues,
  options: { includeStock: boolean },
): { errors: FieldErrors; payload?: VariantFormValuesPayload } {
  const errors: FieldErrors = {};

  const size = values.size.trim();
  if (!size) errors.size = 'Indica la talla.';
  else if (size.length > 30) errors.size = 'La talla admite hasta 30 caracteres.';

  const color = values.color.trim();
  if (!color) errors.color = 'Indica el color.';
  else if (color.length > 40) errors.color = 'El color admite hasta 40 caracteres.';

  const colorHex = values.colorHex.trim();
  if (colorHex && !HEX_COLOR.test(colorHex)) {
    errors.colorHex = 'Usa formato hexadecimal #RRGGBB.';
  }

  const sku = values.sku.trim().toUpperCase();
  if (sku && (sku.length < 2 || sku.length > 60)) {
    errors.sku = 'El SKU debe tener entre 2 y 60 caracteres.';
  }

  let stock: number | undefined;
  if (options.includeStock) {
    const parsed = parseNonNegativeInt(values.stock);
    if (parsed === null || parsed > 99999) {
      errors.stock = 'El stock inicial debe ser un entero entre 0 y 99 999.';
    } else {
      stock = parsed;
    }
  }

  const minStock = values.minStock.trim() ? parseNonNegativeInt(values.minStock) : 0;
  if (minStock === null || minStock > 9999) {
    errors.minStock = 'El stock mínimo debe ser un entero entre 0 y 9 999.';
  }

  if (Object.keys(errors).length > 0) return { errors };

  if (options.includeStock) {
    const payload: VariantCreatePayload = {
      size,
      color,
      ...(colorHex ? { colorHex: colorHex.toUpperCase() } : {}),
      ...(sku ? { sku } : {}),
      stock: stock as number,
      minStock: minStock as number,
    };
    return { errors, payload };
  }

  const payload: VariantUpdatePayload = {
    size,
    color,
    colorHex: colorHex ? colorHex.toUpperCase() : null,
    ...(sku ? { sku } : {}),
    minStock: minStock as number,
    isActive: values.isActive,
  };
  return { errors, payload };
}

export interface CategoryFormValues {
  name: string;
  description: string;
  isActive: boolean;
}

export function validateCategoryForm(values: CategoryFormValues): {
  errors: FieldErrors;
  payload?: { name: string; description?: string; isActive: boolean };
} {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (name.length < 2) errors.name = 'El nombre debe tener al menos 2 caracteres.';
  else if (name.length > 80) errors.name = 'El nombre admite hasta 80 caracteres.';
  if (values.description.trim().length > 500) {
    errors.description = 'La descripción admite hasta 500 caracteres.';
  }
  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    payload: {
      name,
      description: values.description.trim() || undefined,
      isActive: values.isActive,
    },
  };
}

export interface SettingsFormValues {
  storeName: string;
  currency: string;
  exchangeRate: string;
  taxRate: string;
  shippingCost: string;
  freeShippingThreshold: string;
  lowStockThreshold: string;
  storeEmail: string;
  storePhone: string;
  pickupAddress: string;
  instagram: string;
}

export function settingsToForm(settings: StoreSettings): SettingsFormValues {
  return {
    storeName: settings.storeName,
    currency: settings.currency,
    exchangeRate: String(settings.exchangeRate),
    taxRate: String(settings.taxRate),
    shippingCost: String(settings.shippingCost),
    freeShippingThreshold: String(settings.freeShippingThreshold),
    lowStockThreshold: String(settings.lowStockThreshold),
    storeEmail: settings.storeEmail,
    storePhone: settings.storePhone,
    pickupAddress: settings.pickupAddress,
    instagram: settings.instagram,
  };
}

export function validateSettingsForm(values: SettingsFormValues): {
  errors: FieldErrors;
  payload?: Partial<StoreSettings>;
} {
  const errors: FieldErrors = {};

  const storeName = values.storeName.trim();
  if (storeName.length < 2 || storeName.length > 80) {
    errors.storeName = 'El nombre de la tienda debe tener entre 2 y 80 caracteres.';
  }

  if (values.currency !== 'PEN' && values.currency !== 'USD') {
    errors.currency = 'Elige una moneda válida.';
  }

  const exchangeRate = parseMoneyInput(values.exchangeRate);
  if (exchangeRate === null || exchangeRate < 0.01 || exchangeRate > 1000) {
    errors.exchangeRate = 'El tipo de cambio debe estar entre 0.01 y 1000.';
  } else if (!/^\d+(\.\d{1,4})?$/.test(values.exchangeRate.trim().replace(',', '.'))) {
    errors.exchangeRate = 'Usa hasta 4 decimales.';
  }

  const taxRate = parseMoneyInput(values.taxRate);
  if (taxRate === null || taxRate < 0 || taxRate > 100) {
    errors.taxRate = 'El IGV debe estar entre 0 y 100.';
  }

  const shippingCost = parseMoneyInput(values.shippingCost);
  if (shippingCost === null || shippingCost < 0 || shippingCost > 9999) {
    errors.shippingCost = 'Ingresa un costo de envío entre 0 y 9 999.';
  }

  const freeShippingThreshold = parseMoneyInput(values.freeShippingThreshold);
  if (freeShippingThreshold === null || freeShippingThreshold < 0 || freeShippingThreshold > 999999) {
    errors.freeShippingThreshold = 'Ingresa un umbral válido (0 a 999 999).';
  }

  const lowStockThreshold = parseNonNegativeInt(values.lowStockThreshold);
  if (lowStockThreshold === null || lowStockThreshold > 9999) {
    errors.lowStockThreshold = 'Ingresa un entero entre 0 y 9 999.';
  }

  const storeEmail = values.storeEmail.trim();
  if (!isValidEmail(storeEmail) || storeEmail.length > 120) {
    errors.storeEmail = 'Ingresa un correo válido.';
  }

  const storePhone = values.storePhone.trim();
  if (storePhone.length > 40) errors.storePhone = 'El teléfono admite hasta 40 caracteres.';

  const pickupAddress = values.pickupAddress.trim();
  if (pickupAddress.length > 200) {
    errors.pickupAddress = 'La dirección admite hasta 200 caracteres.';
  }

  const instagram = values.instagram.trim();
  if (instagram.length > 80) errors.instagram = 'El usuario admite hasta 80 caracteres.';

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    payload: {
      storeName,
      currency: values.currency as Currency,
      exchangeRate: exchangeRate as number,
      taxRate: taxRate as number,
      shippingCost: shippingCost as number,
      freeShippingThreshold: freeShippingThreshold as number,
      lowStockThreshold: lowStockThreshold as number,
      storeEmail,
      storePhone,
      pickupAddress,
      instagram,
    },
  };
}

export interface UserFormValues {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  password: string;
}

export function emptyUserForm(): UserFormValues {
  return { fullName: '', email: '', phone: '', role: 'CASHIER', password: '' };
}

export interface UserFormPayload {
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  password: string;
}

const USER_ROLES: Role[] = ['ADMIN', 'CASHIER', 'WAREHOUSE', 'CUSTOMER'];

export function validateUserForm(values: UserFormValues): {
  errors: FieldErrors;
  payload?: UserFormPayload;
} {
  const errors: FieldErrors = {};

  const fullName = values.fullName.trim();
  if (fullName.length < 3 || fullName.length > 120) {
    errors.fullName = 'El nombre debe tener entre 3 y 120 caracteres.';
  }

  const email = values.email.trim().toLowerCase();
  if (!isValidEmail(email) || email.length > 120) {
    errors.email = 'Ingresa un correo válido.';
  }

  let phone: string | undefined;
  if (values.phone.trim()) {
    const normalized = normalizePhone(values.phone);
    if (!isValidInternationalPhone(normalized)) {
      errors.phone = 'Usa formato internacional, por ejemplo +51999111222.';
    } else {
      phone = normalized;
    }
  }

  const role = values.role as Role;
  if (!USER_ROLES.includes(role)) {
    errors.role = 'Elige un rol válido.';
  }

  if (!isValidPassword(values.password)) {
    errors.password =
      'La contraseña debe tener 8 a 72 caracteres, con mayúscula, minúscula y número.';
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    payload: { fullName, email, phone, role, password: values.password },
  };
}

export interface UserEditFormValues {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  password: string;
  isActive: boolean;
}

export interface UserUpdateFormPayload {
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  password?: string;
}

/** Validación de la edición de usuario: la contraseña es opcional (vacía = sin cambios). */
export function validateUserUpdateForm(values: UserEditFormValues): {
  errors: FieldErrors;
  payload?: UserUpdateFormPayload;
} {
  const errors: FieldErrors = {};

  const fullName = values.fullName.trim();
  if (fullName.length < 3 || fullName.length > 120) {
    errors.fullName = 'El nombre debe tener entre 3 y 120 caracteres.';
  }

  const email = values.email.trim().toLowerCase();
  if (!isValidEmail(email) || email.length > 120) {
    errors.email = 'Ingresa un correo válido.';
  }

  let phone: string | null = null;
  if (values.phone.trim()) {
    const normalized = normalizePhone(values.phone);
    if (!isValidInternationalPhone(normalized)) {
      errors.phone = 'Usa formato internacional, por ejemplo +51999111222.';
    } else {
      phone = normalized;
    }
  }

  const role = values.role as Role;
  if (!USER_ROLES.includes(role)) {
    errors.role = 'Elige un rol válido.';
  }

  if (values.password && !isValidPassword(values.password)) {
    errors.password =
      'La contraseña debe tener 8 a 72 caracteres, con mayúscula, minúscula y número.';
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    payload: {
      fullName,
      email,
      phone,
      role,
      isActive: values.isActive,
      ...(values.password ? { password: values.password } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Resumen (dashboard)
// ---------------------------------------------------------------------------

const SHORT_WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** Etiqueta corta para un día "YYYY-MM-DD": "lun 28". */
export function formatShortDay(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return dateKey;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return dateKey;
  return `${SHORT_WEEKDAYS[date.getDay()]} ${day}`;
}

export function maxSalesRevenue(
  salesByDay: ReadonlyArray<{ revenuePEN: number }>,
): number {
  return salesByDay.reduce(
    (max, day) => Math.max(max, Number.isFinite(day.revenuePEN) ? day.revenuePEN : 0),
    0,
  );
}

/** Altura relativa (0-100 %) de la barra de ventas del día. */
export function salesBarPercent(revenuePEN: number, maxRevenuePEN: number): number {
  if (!Number.isFinite(revenuePEN) || revenuePEN <= 0) return 0;
  if (!Number.isFinite(maxRevenuePEN) || maxRevenuePEN <= 0) return 0;
  return Math.max(4, Math.min(100, Math.round((revenuePEN / maxRevenuePEN) * 100)));
}
