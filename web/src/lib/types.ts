import type { Currency } from '../logic/money.ts';
import type {
  DeliveryType,
  PaymentMethod,
  PaymentStatus,
  Role,
  SaleStatus,
} from '../logic/order.ts';

export type { Currency, DeliveryType, PaymentMethod, PaymentStatus, Role, SaleStatus };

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
