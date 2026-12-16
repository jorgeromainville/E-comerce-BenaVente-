import { DeliveryType } from '../../generated/prisma/client.js';
import {
  calculateShippingCost,
  priceOrderLine,
  summarizeSaleLines,
} from './order-pricing.js';

describe('order pricing', () => {
  it('tarifa una línea en soles con IGV incluido', () => {
    const line = priceOrderLine(
      { unitPricePen: 79.9, quantity: 2, taxRate: 18 },
      'PEN',
      3.75,
    );

    expect(line.unitPrice).toBe(79.9);
    expect(line.lineTotal).toBe(159.8);
    expect(line.taxAmount).toBe(24.38);
  });

  it('convierte el precio base a dólares y aplica descuento en la moneda de venta', () => {
    const line = priceOrderLine(
      { unitPricePen: 150, quantity: 1, taxRate: 18, discount: 5 },
      'USD',
      3.75,
    );

    expect(line.unitPrice).toBe(40);
    expect(line.lineTotal).toBe(35);
    expect(line.taxAmount).toBe(5.34);
  });

  it('consolida subtotal antes de descuento, descuento total y total neto', () => {
    const lines = [
      priceOrderLine(
        { unitPricePen: 100, quantity: 2, taxRate: 18, discount: 10 },
        'PEN',
        3.75,
      ),
      priceOrderLine(
        { unitPricePen: 50, quantity: 1, taxRate: 18 },
        'PEN',
        3.75,
      ),
    ];

    const totals = summarizeSaleLines(lines);

    expect(totals.subtotal).toBe(250);
    expect(totals.discountTotal).toBe(10);
    expect(totals.total).toBe(240);
    expect(totals.taxTotal).toBe(36.61);
  });

  it('no cobra envío en recojo en tienda', () => {
    expect(
      calculateShippingCost({
        deliveryType: DeliveryType.PICKUP,
        subtotal: 50,
        currency: 'PEN',
        exchangeRate: 3.75,
        shippingCostPen: 12,
        freeShippingThresholdPen: 150,
      }),
    ).toBe(0);
  });

  it('cobra envío en delivery bajo el umbral y lo convierte a dólares si aplica', () => {
    expect(
      calculateShippingCost({
        deliveryType: DeliveryType.DELIVERY,
        subtotal: 100,
        currency: 'PEN',
        exchangeRate: 3.75,
        shippingCostPen: 12,
        freeShippingThresholdPen: 150,
      }),
    ).toBe(12);

    expect(
      calculateShippingCost({
        deliveryType: DeliveryType.DELIVERY,
        subtotal: 20,
        currency: 'USD',
        exchangeRate: 3.75,
        shippingCostPen: 12,
        freeShippingThresholdPen: 150,
      }),
    ).toBe(3.2);
  });

  it('da envío gratis al alcanzar el umbral en soles', () => {
    expect(
      calculateShippingCost({
        deliveryType: DeliveryType.DELIVERY,
        subtotal: 150,
        currency: 'PEN',
        exchangeRate: 3.75,
        shippingCostPen: 12,
        freeShippingThresholdPen: 150,
      }),
    ).toBe(0);

    expect(
      calculateShippingCost({
        deliveryType: DeliveryType.DELIVERY,
        subtotal: 40,
        currency: 'USD',
        exchangeRate: 3.75,
        shippingCostPen: 12,
        freeShippingThresholdPen: 150,
      }),
    ).toBe(0);
  });
});
