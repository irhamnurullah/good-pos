export interface TenantPricingSettings {
  tax_percent: number;
  service_charge_percent: number;
  service_dine_in_only: boolean;
  rounding_unit: number;
}

export interface CalcLineInput {
  unit_price: number;
  qty: number;
  discount_percent?: number | null;
}

export interface CalcLineResult {
  gross: number;
  discount: number;
  total_price: number;
}

export interface OrderTotals {
  subtotal: number;
  discount_total: number;
  service_charge: number;
  tax_amount: number;
  rounding: number;
  payment_amount: number;
}

export const DEFAULT_PRICING: TenantPricingSettings = {
  tax_percent: 11,
  service_charge_percent: 5,
  service_dine_in_only: true,
  rounding_unit: 100,
};

export function calcLine(line: CalcLineInput): CalcLineResult {
  const gross = line.unit_price * line.qty;
  const discount = Math.round((gross * (line.discount_percent ?? 0)) / 100);
  return { gross, discount, total_price: Math.max(0, gross - discount) };
}

/**
 * Urutan hitung sesuai desain Figma:
 * subtotal (setelah diskon item) → service charge → PPN atas (subtotal + service)
 * → pembulatan ke atas ke kelipatan `rounding_unit`.
 */
export function calcOrderTotals(
  lines: CalcLineInput[],
  typeOrder: string,
  settings: TenantPricingSettings,
): OrderTotals {
  let subtotal = 0;
  let discountTotal = 0;
  for (const line of lines) {
    const r = calcLine(line);
    subtotal += r.total_price;
    discountTotal += r.discount;
  }

  const serviceApplies =
    !settings.service_dine_in_only || typeOrder === 'dine-in';
  const serviceCharge = serviceApplies
    ? Math.round((subtotal * settings.service_charge_percent) / 100)
    : 0;
  const taxAmount = Math.round(
    ((subtotal + serviceCharge) * settings.tax_percent) / 100,
  );
  const raw = subtotal + serviceCharge + taxAmount;
  const unit = settings.rounding_unit > 0 ? settings.rounding_unit : 1;
  const rounded = Math.ceil(raw / unit) * unit;

  return {
    subtotal,
    discount_total: discountTotal,
    service_charge: serviceCharge,
    tax_amount: taxAmount,
    rounding: rounded - raw,
    payment_amount: rounded,
  };
}
