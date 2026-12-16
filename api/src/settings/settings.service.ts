import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { Currency } from '../common/utils/money.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';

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

const SETTING_KEYS: Record<keyof StoreSettings, string> = {
  storeName: 'store_name',
  currency: 'currency',
  exchangeRate: 'exchange_rate',
  taxRate: 'tax_rate',
  shippingCost: 'shipping_cost',
  freeShippingThreshold: 'free_shipping_threshold',
  lowStockThreshold: 'low_stock_threshold',
  storeEmail: 'store_email',
  storePhone: 'store_phone',
  pickupAddress: 'pickup_address',
  instagram: 'instagram',
};

const SETTING_DESCRIPTIONS: Record<string, string> = {
  store_name: 'Nombre comercial de la tienda',
  currency: 'Moneda base de la tienda',
  exchange_rate: 'Soles por dólar usado para mostrar y cobrar en USD',
  tax_rate: 'IGV incluido en los precios de tienda (%)',
  shipping_cost: 'Costo de envío a domicilio en soles',
  free_shipping_threshold: 'Monto mínimo en soles para envío gratis',
  low_stock_threshold: 'Umbral por defecto de stock bajo por variante',
  store_email: 'Correo público de atención',
  store_phone: 'Teléfono público de atención',
  pickup_address: 'Dirección de recojo en tienda',
  instagram: 'Usuario público de Instagram',
};

const DEFAULT_SETTINGS: StoreSettings = {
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

type SettingsClient = Pick<PrismaService, 'storeSetting'> | Prisma.TransactionClient;

function parseSetting<K extends keyof StoreSettings>(
  key: K,
  value: unknown,
): StoreSettings[K] {
  const fallback = DEFAULT_SETTINGS[key];

  if (typeof fallback === 'number') {
    const parsed = typeof value === 'number' ? value : Number(value);
    return (Number.isFinite(parsed) ? parsed : fallback) as StoreSettings[K];
  }

  if (key === 'currency') {
    return (value === 'USD' ? 'USD' : fallback) as StoreSettings[K];
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    return value as StoreSettings[K];
  }

  return fallback;
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Devuelve la configuración tipada de la tienda. Acepta un cliente de
   * transacción para leer settings dentro de operaciones atómicas.
   */
  async getSettings(client: SettingsClient = this.prisma): Promise<StoreSettings> {
    const rows = await client.storeSetting.findMany({
      where: { key: { in: Object.values(SETTING_KEYS) } },
    });
    const byKey = new Map(rows.map((row) => [row.key, row.value]));

    const result = {} as StoreSettings;
    const writable = result as unknown as Record<string, unknown>;
    for (const field of Object.keys(SETTING_KEYS) as Array<keyof StoreSettings>) {
      writable[field] = parseSetting(field, byKey.get(SETTING_KEYS[field]));
    }
    return result;
  }

  async getPublicSettings(): Promise<StoreSettings> {
    return this.getSettings();
  }

  async getAdminSettings() {
    const settings = await this.getSettings();
    const rows = await this.prisma.storeSetting.findMany({
      orderBy: { key: 'asc' },
    });

    return {
      settings,
      items: rows,
      keys: SETTING_KEYS,
    };
  }

  async update(dto: UpdateSettingsDto) {
    const entries = (Object.keys(SETTING_KEYS) as Array<keyof StoreSettings>)
      .filter((field) => dto[field] !== undefined)
      .map((field) => ({
        key: SETTING_KEYS[field],
        value: dto[field] as Prisma.InputJsonValue,
      }));

    for (const entry of entries) {
      await this.prisma.storeSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: {
          key: entry.key,
          value: entry.value,
          description: SETTING_DESCRIPTIONS[entry.key] ?? null,
        },
      });
    }

    return this.getAdminSettings();
  }
}
