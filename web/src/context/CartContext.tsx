import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  addCartItem,
  clearCartRequest,
  errorMessage,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../lib/api';
import { getOrCreateGuestSessionId } from '../lib/session';
import type { Cart, CartItem } from '../lib/types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface CartContextValue {
  cart: Cart | null;
  items: CartItem[];
  itemCount: number;
  loading: boolean;
  error: string | null;
  mutatingVariantId: string | null;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  refresh: () => Promise<void>;
  addItem: (variantId: string, quantity: number) => Promise<Cart>;
  updateItem: (variantId: string, quantity: number) => Promise<boolean>;
  removeItem: (variantId: string) => Promise<boolean>;
  clear: () => Promise<boolean>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutatingVariantId, setMutatingVariantId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((open) => !open), []);

  // Carga inicial y cada cambio de usuario (login, logout, expiración).
  useEffect(() => {
    if (initializing) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = user ? await getCart() : await getCart(getOrCreateGuestSessionId());
        if (!cancelled) setCart(data);
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err, 'No pudimos cargar tu carrito.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, initializing]);

  const refresh = useCallback(async () => {
    try {
      const data = user ? await getCart() : await getCart(getOrCreateGuestSessionId());
      setCart(data);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, 'No pudimos actualizar tu carrito.'));
    }
  }, [user]);

  const addItem = useCallback(
    async (variantId: string, quantity: number): Promise<Cart> => {
      const sessionId = user ? undefined : getOrCreateGuestSessionId();
      setMutatingVariantId(variantId);
      try {
        const next = await addCartItem(variantId, quantity, sessionId);
        setCart(next);
        setError(null);
        return next;
      } finally {
        setMutatingVariantId(null);
      }
    },
    [user],
  );

  const updateItem = useCallback(
    async (variantId: string, quantity: number): Promise<boolean> => {
      const sessionId = user ? undefined : getOrCreateGuestSessionId();
      setMutatingVariantId(variantId);
      try {
        const next = await updateCartItem(variantId, quantity, sessionId);
        setCart(next);
        setError(null);
        return true;
      } catch (err) {
        toast.error(errorMessage(err, 'No pudimos actualizar la cantidad.'));
        await refresh();
        return false;
      } finally {
        setMutatingVariantId(null);
      }
    },
    [user, toast, refresh],
  );

  const removeItem = useCallback(
    async (variantId: string): Promise<boolean> => {
      const sessionId = user ? undefined : getOrCreateGuestSessionId();
      setMutatingVariantId(variantId);
      try {
        const next = await removeCartItem(variantId, sessionId);
        setCart(next);
        setError(null);
        return true;
      } catch (err) {
        toast.error(errorMessage(err, 'No pudimos quitar la prenda del carrito.'));
        await refresh();
        return false;
      } finally {
        setMutatingVariantId(null);
      }
    },
    [user, toast, refresh],
  );

  const clear = useCallback(async (): Promise<boolean> => {
    const sessionId = user ? undefined : getOrCreateGuestSessionId();
    try {
      const next = await clearCartRequest(sessionId);
      setCart(next);
      setError(null);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos vaciar el carrito.'));
      return false;
    }
  }, [user, toast]);

  const items = cart?.items ?? [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      items,
      itemCount,
      loading,
      error,
      mutatingVariantId,
      isOpen,
      openCart,
      closeCart,
      toggleCart,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
    }),
    [
      cart,
      items,
      itemCount,
      loading,
      error,
      mutatingVariantId,
      isOpen,
      openCart,
      closeCart,
      toggleCart,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart debe usarse dentro de CartProvider');
  return context;
}
