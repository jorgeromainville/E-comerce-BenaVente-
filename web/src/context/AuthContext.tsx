import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AUTH_EXPIRED_EVENT,
  ApiError,
  clearSession,
  getAccessToken,
  getProfile,
  getRefreshToken,
  getStoredUser,
  isApiError,
  loginRequest,
  logoutRequest,
  mergeCart,
  registerRequest,
  storeSession,
  storeUser,
} from '../lib/api';
import {
  clearGuestSessionId,
  getGuestSessionId,
} from '../lib/session';
import type { AuthUser, RegisterPayload } from '../lib/types';
import { useToast } from './ToastContext';

interface AuthResult {
  user: AuthUser;
  merged: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (payload: RegisterPayload) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [user, setUser] = useState<AuthUser | null>(() =>
    getAccessToken() || getRefreshToken() ? getStoredUser() : null,
  );
  const [initializing, setInitializing] = useState(true);
  const userRef = useRef(user);
  userRef.current = user;

  // Restaura y valida la sesión guardada al cargar la app.
  useEffect(() => {
    let active = true;

    async function restore() {
      const hasTokens = Boolean(getAccessToken() || getRefreshToken());
      if (!hasTokens) {
        if (active) {
          setUser(null);
          setInitializing(false);
        }
        return;
      }

      try {
        const profile = await getProfile();
        if (!active) return;
        storeUser(profile);
        setUser(profile);
      } catch (error) {
        if (!active) return;
        if (isApiError(error) && (error.statusCode === 401 || error.statusCode === 403)) {
          clearSession();
          setUser(null);
        } else {
          // Sin red: conservamos la sesión local para reintentar luego.
          setUser(getStoredUser());
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    void restore();
    return () => {
      active = false;
    };
  }, []);

  // El cliente HTTP emite este evento cuando el refresh token ya no sirve.
  useEffect(() => {
    function handleExpired() {
      clearSession();
      const hadUser = Boolean(userRef.current);
      setUser(null);
      if (hadUser) {
        toastRef.current.warning('Tu sesión expiró. Vuelve a iniciar sesión.');
      }
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const session = await loginRequest(email, password);
    storeSession(session);

    // Fusiona el carrito de invitado antes de publicar el usuario para que
    // el CartProvider cargue directamente el carrito ya fusionado.
    let merged = 0;
    const guestSessionId = getGuestSessionId();
    if (guestSessionId) {
      try {
        const result = await mergeCart(guestSessionId);
        merged = result.merged;
        clearGuestSessionId();
      } catch {
        // Si la fusión falla, el usuario conserva su carrito autenticado.
      }
    }

    setUser(session.user);
    return { user: session.user, merged };
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthResult> => {
      await registerRequest(payload);
      return login(payload.email, payload.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      await logoutRequest(refreshToken);
    }
    clearSession();
    clearGuestSessionId();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, initializing, login, register, logout }),
    [user, initializing, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}

export { ApiError };
