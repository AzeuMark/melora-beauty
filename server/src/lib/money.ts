export const FREE_SHIPPING_THRESHOLD_CENTAVOS = 150000; // ₱1,500.00
export const DELIVERY_FEE_CENTAVOS = 8500; // ₱85.00
export const MAX_DISTINCT_SKUS = 24;
export const MAX_QTY_PER_SKU = 10;
export const LOW_STOCK_THRESHOLD = 5;

export type FulfillmentMethod = 'delivery' | 'pickup';

export interface PricedLineInput {
  sku: string;
  unitCentavos: number;
  qty: number;
}

export interface VoucherRule {
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  minCentavos: number;
  capCentavos: number;
  active: boolean;
}

export interface TotalsResult {
  subtotalCentavos: number;
  discountCentavos: number;
  shippingCentavos: number;
  totalCentavos: number;
  remainingForFreeShippingCentavos: number;
}

export function normalizeVoucherCode(code?: string | null): string | undefined {
  if (!code) return undefined;
  const trimmed = code.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function mergeSkuItems<T extends { sku: string; qty: number }>(items: T[]): Array<{ sku: string; qty: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const sku = item.sku.trim();
    const prev = map.get(sku) ?? 0;
    map.set(sku, prev + item.qty);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([sku, qty]) => ({ sku, qty }));
}

export function computeVoucherDiscount(
  subtotalCentavos: number,
  voucher: VoucherRule | null | undefined,
): { ok: true; discountCentavos: number } | { ok: false; reason: string } {
  if (!voucher) {
    return { ok: true, discountCentavos: 0 };
  }
  if (!voucher.active) {
    return { ok: false, reason: 'This voucher code is no longer active.' };
  }
  if (subtotalCentavos < voucher.minCentavos) {
    const minPesos = (voucher.minCentavos / 100).toLocaleString('en-PH', {
      minimumFractionDigits: voucher.minCentavos % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return {
      ok: false,
      reason: `Voucher ${voucher.code} requires a minimum subtotal of ₱${minPesos}. Remove the code or add more items.`,
    };
  }

  let rawDiscount = 0;
  if (voucher.kind === 'percent') {
    rawDiscount = Math.floor((subtotalCentavos * voucher.value) / 100);
  } else {
    rawDiscount = voucher.value;
  }

  const discountCentavos = Math.max(0, Math.min(rawDiscount, voucher.capCentavos, subtotalCentavos));
  return { ok: true, discountCentavos };
}

export function calculateOrderTotals(params: {
  items: PricedLineInput[];
  fulfillment: FulfillmentMethod;
  voucher?: VoucherRule | null;
}): { ok: true; totals: TotalsResult } | { ok: false; reason: string } {
  let subtotalCentavos = 0;
  for (const item of params.items) {
    if (!Number.isSafeInteger(item.unitCentavos) || item.unitCentavos <= 0) {
      return { ok: false, reason: `Invalid unit price for ${item.sku}.` };
    }
    if (!Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > MAX_QTY_PER_SKU) {
      return { ok: false, reason: `Quantity for ${item.sku} must be between 1 and ${MAX_QTY_PER_SKU}.` };
    }
    subtotalCentavos += item.unitCentavos * item.qty;
  }

  const discountResult = computeVoucherDiscount(subtotalCentavos, params.voucher);
  if (!discountResult.ok) {
    return discountResult;
  }

  const shippingCentavos =
    params.fulfillment === 'pickup' || subtotalCentavos >= FREE_SHIPPING_THRESHOLD_CENTAVOS
      ? 0
      : DELIVERY_FEE_CENTAVOS;

  const remainingForFreeShippingCentavos =
    params.fulfillment === 'pickup'
      ? 0
      : Math.max(0, FREE_SHIPPING_THRESHOLD_CENTAVOS - subtotalCentavos);

  const totalCentavos = subtotalCentavos - discountResult.discountCentavos + shippingCentavos;

  return {
    ok: true,
    totals: {
      subtotalCentavos,
      discountCentavos: discountResult.discountCentavos,
      shippingCentavos,
      totalCentavos,
      remainingForFreeShippingCentavos,
    },
  };
}
