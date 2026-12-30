import type {
  Address,
  AddressPayload,
  AdjustInventoryPayload,
  AdminSettingsResponse,
  AdminUser,
  AuthSession,
  AuthUser,
  Cart,
  CashMovement,
  CashMovementPayload,
  CashSession,
  Category,
  CloseCashSessionPayload,
  CreateCategoryPayload,
  CreateOrderPayload,
  CreateProductPayload,
  CreateUserPayload,
  CreateVariantPayload,
  DashboardStats,
  InventoryMovement,
  KardexResult,
  LowStockItem,
  MockpayConfirmResult,
  MockpayIntent,
  MergeCartResult,
  OpenCashSessionPayload,
  Paginated,
  PosSalePayload,
  Product,
  ProductDetail,
  PublicUser,
  RegisterPayload,
  Sale,
  StoreSettings,
  UpdateCategoryPayload,
  UpdateProductPayload,
  UpdateShipmentPayload,
  UpdateUserPayload,
  UpdateVariantPayload,
} from './types';

export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

const ACCESS_KEY = 'bv_access_token';
const REFRESH_KEY = 'bv_refresh_token';
const USER_KEY = 'bv_user';
export const AUTH_EXPIRED_EVENT = 'bv:auth-expired';

interface ApiEnvelope<T> {
  success: boolean;
  statusCode: number;
  timestamp: string;
  path: string;
  data: T;
}

export class ApiError extends Error {
  statusCode: number;
  details: string[];

  constructor(message: string, statusCode = 0, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Mensaje legible para cualquier error atrapado en la UI. */
export function errorMessage(error: unknown, fallback = 'Algo salió mal. Inténtalo otra vez.'): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// ---------------------------------------------------------------------------
// Tokens y sesión (localStorage)
// ---------------------------------------------------------------------------

function storageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // sin almacenamiento disponible
  }
}

function storageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // sin almacenamiento disponible
  }
}

export function getAccessToken(): string | null {
  return storageGet(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return storageGet(REFRESH_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = storageGet(USER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function storeUser(user: AuthUser): void {
  storageSet(USER_KEY, JSON.stringify(user));
}

export function storeSession(session: AuthSession): void {
  storageSet(ACCESS_KEY, session.accessToken);
  storageSet(REFRESH_KEY, session.refreshToken);
  if (session.user) {
    storeUser(session.user);
  }
}

export function clearSession(): void {
  storageRemove(ACCESS_KEY);
  storageRemove(REFRESH_KEY);
  storageRemove(USER_KEY);
}

function notifyAuthExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
}

// ---------------------------------------------------------------------------
// Fetch con refresco automático de token
// ---------------------------------------------------------------------------

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Adjunta el access token si existe (por defecto true). */
  auth?: boolean;
  /** Evita reintentar tras 401 (para endpoints de auth). */
  noRetry?: boolean;
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function doFetch(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  try {
    return await fetch(buildUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      'No pudimos conectar con la tienda. Revisa tu conexión e inténtalo otra vez.',
      0,
    );
  }
}

function extractError(body: unknown, fallback: string): { message: string; details: string[] } {
  if (body && typeof body === 'object') {
    const record = body as { message?: unknown; error?: unknown };
    if (Array.isArray(record.message)) {
      const details = record.message.map((item) => String(item));
      return { message: details.join(' '), details };
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return { message: record.message, details: [record.message] };
    }
    if (typeof record.error === 'string' && record.error.trim()) {
      return { message: record.error, details: [record.error] };
    }
  }
  return { message: fallback, details: [] };
}

async function unwrap<T>(response: Response): Promise<T> {
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const fallback =
      response.status >= 500
        ? 'La tienda está teniendo un problema. Inténtalo en unos minutos.'
        : `No pudimos completar la operación (HTTP ${response.status}).`;
    const { message, details } = extractError(body, fallback);
    throw new ApiError(message, response.status, details);
  }

  if (body && typeof body === 'object' && 'data' in body) {
    return (body as ApiEnvelope<T>).data;
  }
  return body as T;
}

let refreshInFlight: Promise<string | null> | null = null;

async function performRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  let response: Response;
  try {
    response = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    return null;
  }

  const text = await response.text();
  let payload: ApiEnvelope<AuthSession> | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as ApiEnvelope<AuthSession>;
    } catch {
      payload = null;
    }
  }

  if (!response.ok || !payload?.data?.accessToken) {
    if (response.status === 401 || response.status === 403) {
      clearSession();
      notifyAuthExpired();
    }
    return null;
  }

  storeSession(payload.data);
  return payload.data.accessToken;
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const useAuth = options.auth !== false;
  const token = useAuth ? getAccessToken() : null;
  let response = await doFetch(path, options, token);

  const canRefresh =
    response.status === 401 &&
    useAuth &&
    !options.noRetry &&
    Boolean(getRefreshToken()) &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/login');

  if (canRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await doFetch(path, options, newToken);
    }
  }

  return unwrap<T>(response);
}

function queryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const result = search.toString();
  return result ? `?${result}` : '';
}

// ---------------------------------------------------------------------------
// Catálogo y configuración
// ---------------------------------------------------------------------------

export function getSettings(): Promise<StoreSettings> {
  return request<StoreSettings>('/settings/public', { auth: false });
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>('/categories?isActive=true', { auth: false });
}

export function getProducts(params: URLSearchParams | string = ''): Promise<Paginated<Product>> {
  const query = typeof params === 'string' ? params.replace(/^\?/, '') : params.toString();
  return request<Paginated<Product>>(`/products${query ? `?${query}` : ''}`, { auth: false });
}

export function getProduct(slugOrId: string): Promise<ProductDetail> {
  return request<ProductDetail>(`/products/${encodeURIComponent(slugOrId)}`, { auth: false });
}

// ---------------------------------------------------------------------------
// Autenticación
// ---------------------------------------------------------------------------

export function loginRequest(email: string, password: string): Promise<AuthSession> {
  return request<AuthSession>('/auth/login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
    auth: false,
    noRetry: true,
  });
}

export function registerRequest(payload: RegisterPayload): Promise<PublicUser> {
  return request<PublicUser>('/auth/register', {
    method: 'POST',
    body: payload,
    auth: false,
    noRetry: true,
  });
}

export async function logoutRequest(refreshToken: string): Promise<void> {
  try {
    await request<{ revoked: boolean }>('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      noRetry: true,
    });
  } catch {
    // El cierre de sesión local no debe depender de la red.
  }
}

export function getProfile(): Promise<AuthUser> {
  return request<AuthUser>('/auth/profile');
}

// ---------------------------------------------------------------------------
// Carrito (invitado con sessionId o autenticado)
// ---------------------------------------------------------------------------

function sessionQuery(sessionId?: string): string {
  return sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
}

export function getCart(sessionId?: string): Promise<Cart> {
  return request<Cart>(`/cart${sessionQuery(sessionId)}`);
}

export function addCartItem(variantId: string, quantity: number, sessionId?: string): Promise<Cart> {
  return request<Cart>(`/cart/items${sessionQuery(sessionId)}`, {
    method: 'POST',
    body: { variantId, quantity },
  });
}

export function updateCartItem(variantId: string, quantity: number, sessionId?: string): Promise<Cart> {
  return request<Cart>(`/cart/items/${encodeURIComponent(variantId)}${sessionQuery(sessionId)}`, {
    method: 'PATCH',
    body: { quantity },
  });
}

export function removeCartItem(variantId: string, sessionId?: string): Promise<Cart> {
  return request<Cart>(`/cart/items/${encodeURIComponent(variantId)}${sessionQuery(sessionId)}`, {
    method: 'DELETE',
  });
}

export function clearCartRequest(sessionId?: string): Promise<Cart> {
  return request<Cart>(`/cart${sessionQuery(sessionId)}`, { method: 'DELETE' });
}

export function mergeCart(sessionId: string): Promise<MergeCartResult> {
  return request<MergeCartResult>(`/cart/merge?sessionId=${encodeURIComponent(sessionId)}`, {
    method: 'POST',
  });
}

// ---------------------------------------------------------------------------
// Direcciones
// ---------------------------------------------------------------------------

export function getAddresses(): Promise<Address[]> {
  return request<Address[]>('/addresses');
}

export function createAddress(payload: AddressPayload): Promise<Address> {
  return request<Address>('/addresses', { method: 'POST', body: payload });
}

export function updateAddress(id: string, payload: Partial<AddressPayload>): Promise<Address> {
  return request<Address>(`/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload });
}

export function setDefaultAddress(id: string): Promise<Address> {
  return request<Address>(`/addresses/${encodeURIComponent(id)}/default`, { method: 'PATCH' });
}

export function deleteAddress(id: string): Promise<{ id: string; deleted: boolean }> {
  return request<{ id: string; deleted: boolean }>(`/addresses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Pedidos, pagos MockPay y cuenta
// ---------------------------------------------------------------------------

export function createOrder(payload: CreateOrderPayload): Promise<Sale> {
  return request<Sale>('/orders', { method: 'POST', body: payload });
}

export function getMyOrders(params: { page?: number; limit?: number; status?: string } = {}): Promise<Paginated<Sale>> {
  return request<Paginated<Sale>>(`/orders/my${queryString(params)}`);
}

export function getOrder(id: string): Promise<Sale> {
  return request<Sale>(`/orders/${encodeURIComponent(id)}`);
}

export function cancelOrder(id: string, reason?: string): Promise<Sale> {
  return request<Sale>(`/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'PATCH',
    body: reason?.trim() ? { reason: reason.trim() } : {},
  });
}

export function createMockpayIntent(saleId: string): Promise<MockpayIntent> {
  return request<MockpayIntent>(`/payments/mockpay/${encodeURIComponent(saleId)}/intent`, {
    method: 'POST',
  });
}

export function confirmMockpayPayment(saleId: string): Promise<MockpayConfirmResult> {
  return request<MockpayConfirmResult>(`/payments/mockpay/${encodeURIComponent(saleId)}/confirm`, {
    method: 'POST',
  });
}

// ---------------------------------------------------------------------------
// Panel administrativo: resumen
// ---------------------------------------------------------------------------

export function getDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>('/dashboard/stats');
}

// ---------------------------------------------------------------------------
// Panel: pedidos y envíos
// ---------------------------------------------------------------------------

export interface AdminOrdersQuery {
  page?: number;
  limit?: number;
  status?: string;
  deliveryType?: string;
  search?: string;
  from?: string;
  to?: string;
}

export function getAdminOrders(params: AdminOrdersQuery = {}): Promise<Paginated<Sale>> {
  return request<Paginated<Sale>>(`/orders${queryString({ ...params })}`);
}

export function updateShipment(orderId: string, payload: UpdateShipmentPayload): Promise<Sale> {
  return request<Sale>(`/shipments/order/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// Panel: productos, variantes y categorías
// ---------------------------------------------------------------------------

export interface AdminProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  sort?: string;
}

export function getAdminProducts(params: AdminProductsQuery = {}): Promise<Paginated<Product>> {
  return request<Paginated<Product>>(`/products/admin${queryString({ ...params })}`);
}

export function getAdminProduct(id: string): Promise<Product> {
  return request<Product>(`/products/admin/${encodeURIComponent(id)}`);
}

export function createProduct(payload: CreateProductPayload): Promise<Product> {
  return request<Product>('/products', { method: 'POST', body: payload });
}

export function updateProduct(id: string, payload: UpdateProductPayload): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deactivateProduct(id: string): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function addProductVariant(
  productId: string,
  payload: CreateVariantPayload,
): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(productId)}/variants`, {
    method: 'POST',
    body: payload,
  });
}

export function updateProductVariant(
  productId: string,
  variantId: string,
  payload: UpdateVariantPayload,
): Promise<Product> {
  return request<Product>(
    `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    { method: 'PATCH', body: payload },
  );
}

export function deactivateProductVariant(productId: string, variantId: string): Promise<Product> {
  return request<Product>(
    `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    { method: 'DELETE' },
  );
}

export function getAllCategories(): Promise<Category[]> {
  return request<Category[]>('/categories/all');
}

export function createCategory(payload: CreateCategoryPayload): Promise<Category> {
  return request<Category>('/categories', { method: 'POST', body: payload });
}

export function updateCategory(id: string, payload: UpdateCategoryPayload): Promise<Category> {
  return request<Category>(`/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deactivateCategory(id: string): Promise<Category> {
  return request<Category>(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Panel: inventario
// ---------------------------------------------------------------------------

export interface InventoryMovementsQuery {
  page?: number;
  limit?: number;
  productId?: string;
  variantId?: string;
  type?: string;
  from?: string;
  to?: string;
}

export function getInventoryMovements(
  params: InventoryMovementsQuery = {},
): Promise<Paginated<InventoryMovement>> {
  return request<Paginated<InventoryMovement>>(`/inventory/movements${queryString({ ...params })}`);
}

export function getInventoryKardex(
  productId: string,
  params: Omit<InventoryMovementsQuery, 'productId'> = {},
): Promise<KardexResult> {
  return request<KardexResult>(
    `/inventory/kardex/${encodeURIComponent(productId)}${queryString({ ...params })}`,
  );
}

export function getLowStock(): Promise<LowStockItem[]> {
  return request<LowStockItem[]>('/inventory/low-stock');
}

export function adjustInventory(
  productId: string,
  payload: AdjustInventoryPayload,
): Promise<{ product: Product; movement: InventoryMovement }> {
  return request<{ product: Product; movement: InventoryMovement }>(
    `/inventory/${encodeURIComponent(productId)}/adjust`,
    { method: 'POST', body: payload },
  );
}

// ---------------------------------------------------------------------------
// Panel: POS, ventas y caja
// ---------------------------------------------------------------------------

export interface AdminSalesQuery {
  page?: number;
  limit?: number;
  channel?: string;
  status?: string;
  currency?: string;
  search?: string;
  from?: string;
  to?: string;
}

export function getSales(params: AdminSalesQuery = {}): Promise<Paginated<Sale>> {
  return request<Paginated<Sale>>(`/sales${queryString({ ...params })}`);
}

export function getSale(id: string): Promise<Sale> {
  return request<Sale>(`/sales/${encodeURIComponent(id)}`);
}

export function createPosSale(payload: PosSalePayload): Promise<Sale> {
  return request<Sale>('/sales', { method: 'POST', body: payload });
}

export function getCurrentCashSession(terminalId?: string): Promise<CashSession | null> {
  return request<CashSession | null>(`/cash-sessions/current${queryString({ terminalId })}`);
}

export interface CashSessionsQuery {
  page?: number;
  limit?: number;
  status?: string;
  terminalId?: string;
}

export function getCashSessions(params: CashSessionsQuery = {}): Promise<Paginated<CashSession>> {
  return request<Paginated<CashSession>>(`/cash-sessions${queryString({ ...params })}`);
}

export function openCashSession(payload: OpenCashSessionPayload): Promise<CashSession> {
  return request<CashSession>('/cash-sessions/open', { method: 'POST', body: payload });
}

export function closeCashSession(
  id: string,
  payload: CloseCashSessionPayload,
): Promise<CashSession> {
  return request<CashSession>(`/cash-sessions/${encodeURIComponent(id)}/close`, {
    method: 'PATCH',
    body: payload,
  });
}

export function addCashMovement(
  id: string,
  payload: CashMovementPayload,
): Promise<CashMovement> {
  return request<CashMovement>(`/cash-sessions/${encodeURIComponent(id)}/movements`, {
    method: 'POST',
    body: payload,
  });
}

export function getCashMovements(id: string): Promise<CashMovement[]> {
  return request<CashMovement[]>(`/cash-sessions/${encodeURIComponent(id)}/movements`);
}

// ---------------------------------------------------------------------------
// Panel: configuración y usuarios
// ---------------------------------------------------------------------------

export function getAdminSettings(): Promise<AdminSettingsResponse> {
  return request<AdminSettingsResponse>('/settings/admin');
}

export function updateSettings(payload: Partial<StoreSettings>): Promise<AdminSettingsResponse> {
  return request<AdminSettingsResponse>('/settings', { method: 'PATCH', body: payload });
}

export interface AdminUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
}

export function getUsers(params: AdminUsersQuery = {}): Promise<Paginated<AdminUser>> {
  return request<Paginated<AdminUser>>(`/users${queryString({ ...params })}`);
}

export function createUser(payload: CreateUserPayload): Promise<AdminUser> {
  return request<AdminUser>('/users', { method: 'POST', body: payload });
}

export function updateUser(id: string, payload: UpdateUserPayload): Promise<AdminUser> {
  return request<AdminUser>(`/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deactivateUser(id: string): Promise<{ id: string; isActive: boolean }> {
  return request<{ id: string; isActive: boolean }>(`/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
