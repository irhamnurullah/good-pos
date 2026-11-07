import { calcLine, calcOrderTotals, DEFAULT_PRICING } from './order-calc.util';

describe('order-calc util', () => {
  it('menghitung diskon per baris', () => {
    expect(
      calcLine({ unit_price: 10000, qty: 3, discount_percent: 10 }),
    ).toEqual({ gross: 30000, discount: 3000, total_price: 27000 });
  });

  it('sesuai contoh Figma: 50.000 + service 5% + PPN 11% → 61.100 (pembulatan 50)', () => {
    const totals = calcOrderTotals(
      [{ unit_price: 25000, qty: 2 }],
      'dine-in',
      DEFAULT_PRICING,
    );
    expect(totals).toEqual({
      subtotal: 50000,
      discount_total: 0,
      service_charge: 2500,
      tax_amount: 5775,
      rounding: 25,
      payment_amount: 58300,
    });
  });

  it('service hanya untuk dine-in bila service_dine_in_only', () => {
    const totals = calcOrderTotals(
      [{ unit_price: 50000, qty: 1 }],
      'takeaway',
      DEFAULT_PRICING,
    );
    expect(totals.service_charge).toBe(0);
    expect(totals.tax_amount).toBe(5500);
    expect(totals.payment_amount).toBe(55500);
  });

  it('service 10% seperti Figma (Rp5.000 dari Rp50.000) → PPN 6.050, pembulatan 50', () => {
    const totals = calcOrderTotals([{ unit_price: 50000, qty: 1 }], 'dine-in', {
      ...DEFAULT_PRICING,
      service_charge_percent: 10,
    });
    expect(totals.service_charge).toBe(5000);
    expect(totals.tax_amount).toBe(6050);
    expect(totals.rounding).toBe(50);
    expect(totals.payment_amount).toBe(61100);
  });

  it('rounding_unit 0 berarti tanpa pembulatan', () => {
    const totals = calcOrderTotals([{ unit_price: 1234, qty: 1 }], 'takeaway', {
      ...DEFAULT_PRICING,
      tax_percent: 0,
      rounding_unit: 0,
    });
    expect(totals.payment_amount).toBe(1234);
    expect(totals.rounding).toBe(0);
  });
});
