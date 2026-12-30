import type {
  AdjustableMovementType,
  CashMovementType,
  InventoryMovementType,
  ManualCashMovementType,
  PosPaymentMethod,
} from '../logic/admin.ts';
import type { Currency } from '../logic/money.ts';
import type {
  DeliveryType,
  PaymentMethod,
  PaymentStatus,
  Role,
  SaleStatus,
} from '../logic/order.ts';

export type {
  AdjustableMovementType,
  CashMovementType,
  Currency,
  DeliveryType,
  InventoryMovementType,
  ManualCashMovementType,
  PaymentMethod,
  PaymentStatus,
  PosPaymentMethod,
  Role,
  SaleStatus,
};

/** Prisma serializa Decimal como string; algunos mocks podrían devolver número. */
export type DecimalValue = string | number;

export interface StoreSettings {
  storeName: string;
  currency: Currency;
  exchangeRate: number;
  taxRate: number;
  shippingCost: number;
  freeShippingThreshold: number;
  lowStockThreshold: number;
  storeEmail: string;
  storePhone: string;
  pickupAddress: string;
  instagram: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: { products: number };
}

export interface ProductVariant {
  id: string;
  productId: string;
  size: string;
  color: string;
  colorHex: string | null;
  sku: string;
  stock: number;
  reservedStock: number;
  minStock: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  alt: string | null;
  position: number;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: DecimalValue;
  compareAtPrice: DecimalValue | null;
  cost?: DecimalValue | null;
  taxRate: DecimalValue;
  stock: number;
  reservedStock: number;
  minStock: number;
  unit: string;
  imageUrl: string | null;
  featured: boolean;
  isActive: boolean;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string };
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface ProductDetail extends Product {
  related: Product[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface CartProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  price: DecimalValue;
  compareAtPrice: DecimalValue | null;
  imageUrl: string | null;
  isActive: boolean;
  category: { id: string; name: string; slug: string };
}

export interface CartVariant {
  id: string;
  productId: string;
  size: string;
  color: string;
  colorHex: string | null;
  sku: string;
  stock: number;
  reservedStock: number;
  minStock: number;
  isActive: boolean;
  product: CartProduct;
}

export interface CartItem {
  id: string;
  cartId: string;
  variantId: string;
  quantity: number;
  variant: CartVariant;
}

export interface Cart {
  id: string;
  userId: string | null;
  sessionId: string | null;
  items: CartItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MergeCartResult {
  merged: number;
  cart: Cart;
}

export interface Address {
  id: string;
  userId?: string;
  label: string | null;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  district: string | null;
  city: string;
  region: string | null;
  reference: string | null;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddressPayload {
  label?: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  district?: string;
  city: string;
  region?: string;
  reference?: string;
  isDefault?: boolean;
}

export interface CreateOrderPayload {
  paymentMethod: PaymentMethod;
  deliveryType: DeliveryType;
  addressId?: string;
  deliveryAddress?: string;
  deliveryReference?: string;
  contactPhone?: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string | null;
  color: string | null;
  quantity: number;
  unitPrice: DecimalValue;
  unitCost?: DecimalValue;
  taxRate: DecimalValue;
  discount: DecimalValue;
  lineTotal: DecimalValue;
  product?: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    imageUrl: string | null;
  };
  variant?: {
    id: string;
    size: string;
    color: string;
    colorHex: string | null;
    sku: string;
  };
}

export interface SalePayment {
  id: string;
  saleId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: DecimalValue;
  currency: string;
  originalAmount: DecimalValue | null;
  originalCurrency: string | null;
  exchangeRate: DecimalValue | null;
  provider: string | null;
  reference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface SaleStatusEvent {
  id: string;
  saleId: string;
  fromStatus: SaleStatus | null;
  toStatus: SaleStatus;
  userId: string | null;
  note: string | null;
  createdAt: string;
  user?: { id: string; fullName: string; role: Role } | null;
}

export interface Sale {
  id: string;
  code: string;
  channel: 'POS' | 'ONLINE';
  status: SaleStatus;
  customerId: string | null;
  cashierId: string | null;
  cashSessionId: string | null;
  currency: string;
  exchangeRate: DecimalValue;
  subtotal: DecimalValue;
  taxTotal: DecimalValue;
  discountTotal: DecimalValue;
  shippingCost: DecimalValue;
  total: DecimalValue;
  paymentMethod: PaymentMethod;
  amountReceived?: DecimalValue | null;
  changeGiven?: DecimalValue | null;
  deliveryType: DeliveryType;
  deliveryAddress: string | null;
  deliveryReference: string | null;
  contactPhone: string | null;
  trackingCode: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  idempotencyKey?: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: SaleItem[];
  payments: SalePayment[];
  statusEvents?: SaleStatusEvent[];
  customer?: { id: string; fullName: string; email: string; phone?: string | null } | null;
  cashier?: { id: string; fullName: string; email: string } | null;
  cashSession?: { id: string; terminalId: string; status: string } | null;
}

export interface MockpayIntent {
  saleId: string;
  orderCode: string;
  amount: number;
  currency: string;
  originalAmount: number;
  originalCurrency: string;
  exchangeRate: number;
  transactionId: string;
  checkoutUrl: string;
}

export interface MockpayConfirmResult {
  received: boolean;
  duplicated: boolean;
  ignored: boolean;
  orderCode: string;
  paymentStatus: PaymentStatus;
  saleStatus: SaleStatus;
}

// ---------------------------------------------------------------------------
// Panel administrativo y POS
// ---------------------------------------------------------------------------

export interface LowStockItem {
  variantId: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  reservedStock: number;
  minStock: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  categoryName: string;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  variantId: string;
  userId: string | null;
  saleId: string | null;
  type: InventoryMovementType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  unitCost: DecimalValue | null;
  reference: string | null;
  note: string | null;
  createdAt: string;
  product?: { id: string; sku: string; name: string };
  variant?: { id: string; size: string; color: string; sku: string };
  user?: { id: string; fullName: string } | null;
  sale?: { id: string; code: string } | null;
}

export interface KardexResult {
  product: Product;
  movements: InventoryMovement[];
  meta: PaginationMeta;
}

export interface AdjustInventoryPayload {
  variantId: string;
  type: AdjustableMovementType;
  quantity: number;
  unitCost?: number;
  note?: string;
  idempotencyKey?: string;
}

export interface DashboardKpis {
  revenueTodayPEN: number;
  revenueMonthPEN: number;
  salesTodayCount: number;
  todayOrdersCount: number;
  pendingOrders: number;
  pendingPaymentOrders: number;
  deliveredOrders: number;
  lowStockCount: number;
  activeProducts: number;
  customersCount: number;
}

export interface DashboardSale {
  id: string;
  code: string;
  total: DecimalValue;
  currency: string;
  status: SaleStatus;
  createdAt: string;
  customer?: { fullName: string } | null;
  cashier?: { fullName: string } | null;
  items: Array<{ productName: string; quantity: number }>;
}

export interface DashboardStats {
  generatedAt: string;
  kpis: DashboardKpis;
  ordersByStatus: Record<string, number>;
  salesByDay: Array<{ date: string; revenuePEN: number; count: number }>;
  lowStock: LowStockItem[];
  recentOrders: Sale[];
  recentSales: DashboardSale[];
}

export interface UpdateShipmentPayload {
  status: SaleStatus;
  trackingCode?: string;
  notes?: string;
}

export interface CreateVariantPayload {
  size: string;
  color: string;
  colorHex?: string;
  sku?: string;
  stock?: number;
  minStock?: number;
}

export interface UpdateVariantPayload {
  size?: string;
  color?: string;
  colorHex?: string | null;
  sku?: string;
  minStock?: number;
  isActive?: boolean;
}

export interface CreateProductPayload {
  sku: string;
  name: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  cost?: number;
  taxRate?: number;
  minStock?: number;
  unit?: string;
  imageUrl?: string | null;
  categoryId: string;
  featured?: boolean;
  isActive?: boolean;
  variants: CreateVariantPayload[];
}

export type UpdateProductPayload = Partial<
  Omit<CreateProductPayload, 'variants' | 'description' | 'compareAtPrice' | 'imageUrl' | 'cost'>
> & {
  description?: string | null;
  compareAtPrice?: number | null;
  imageUrl?: string | null;
  cost?: number | null;
};

export interface CreateCategoryPayload {
  name: string;
  description?: string;
  isActive?: boolean;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export interface PosSaleItemPayload {
  variantId: string;
  quantity: number;
  discount?: number;
}

export interface PosSalePayload {
  items: PosSaleItemPayload[];
  paymentMethod: PosPaymentMethod;
  customerId?: string;
  terminalId?: string;
  currency?: Currency;
  amountReceived?: number;
  notes?: string;
  idempotencyKey?: string;
}

export interface CashSession {
  id: string;
  userId: string;
  terminalId: string;
  status: 'OPEN' | 'CLOSED';
  openingAmount: DecimalValue;
  expectedCash?: number | null;
  countedCash?: DecimalValue | null;
  difference?: DecimalValue | null;
  openingNotes: string | null;
  closingNotes: string | null;
  openedAt: string;
  closedAt: string | null;
  user?: { id: string; fullName: string; email: string } | null;
  movements?: CashMovement[];
}

export interface CashMovement {
  id: string;
  cashSessionId: string;
  userId: string;
  type: CashMovementType;
  amount: DecimalValue;
  description: string | null;
  createdAt: string;
}

export interface OpenCashSessionPayload {
  terminalId?: string;
  openingAmount: number;
  openingNotes?: string;
}

export interface CloseCashSessionPayload {
  countedCash: number;
  closingNotes?: string;
}

export interface CashMovementPayload {
  type: ManualCashMovementType;
  amount: number;
  description?: string;
}

export interface AdminSettingsResponse {
  settings: StoreSettings;
  items: Array<{ key: string; value: unknown; description: string | null; updatedAt: string }>;
  keys: Record<string, string>;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role?: Role;
}

export interface UpdateUserPayload {
  email?: string;
  password?: string;
  fullName?: string;
  phone?: string | null;
  role?: Role;
  isActive?: boolean;
}
