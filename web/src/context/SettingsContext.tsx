import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { errorMessage, getSettings } from '../lib/api';
import type { Currency, StoreSettings } from '../lib/types';

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'BenaVente',
  currency: 'PEN',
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

const CURRENCY_KEY = 'bv_currency';

function readStoredCurrency(): Currency {
  if (typeof window === 'undefined') return 'PEN';
  try {
    const stored = window.localStorage.getItem(CURRENCY_KEY);
    return stored === 'USD' ? 'USD' : 'PEN';
  } catch {
    return 'PEN';
  }
}

interface SettingsContextValue {
  settings: StoreSettings;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  /** Soles por dólar (tipo de cambio de la tienda). */
  penPerUsd: number;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrencyState] = useState<Currency>(readStoredCurrency);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await getSettings();
      setSettings({ ...DEFAULT_SETTINGS, ...next });
    } catch (err) {
      setError(errorMessage(err, 'No pudimos cargar la configuración de la tienda.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CURRENCY_KEY, next);
      } catch {
        // sin almacenamiento disponible
      }
    }
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      loading,
      error,
      reload,
      currency,
      setCurrency,
      penPerUsd: settings.exchangeRate > 0 ? settings.exchangeRate : DEFAULT_SETTINGS.exchangeRate,
    }),
    [settings, loading, error, reload, currency, setCurrency],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings debe usarse dentro de SettingsProvider');
  return context;
}
