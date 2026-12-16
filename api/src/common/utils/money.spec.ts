import {
  containedTax,
  convertMoney,
  round2,
  sumMoney,
} from './money.js';

describe('money utils', () => {
  it('redondea a dos decimales evitando errores de punto flotante', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(79.9 * 3)).toBe(239.7);
  });

  it('convierte soles a dólares con el tipo de cambio PEN por USD', () => {
    expect(convertMoney(150, 'PEN', 'USD', 3.75)).toBe(40);
    expect(convertMoney(79.9, 'PEN', 'USD', 3.75)).toBe(21.31);
    expect(convertMoney(40, 'USD', 'PEN', 3.75)).toBe(150);
    expect(convertMoney(21.31, 'USD', 'PEN', 3.75)).toBe(79.91);
  });

  it('devuelve el mismo monto redondeado si la moneda no cambia', () => {
    expect(convertMoney(19.999, 'PEN', 'PEN', 3.75)).toBe(20);
  });

  it('calcula el IGV contenido en el precio final', () => {
    expect(containedTax(118, 18)).toBe(18);
    expect(containedTax(100, 0)).toBe(0);
  });

  it('suma importes redondeados', () => {
    expect(sumMoney([0.1, 0.2, 0.3])).toBe(0.6);
  });
});
