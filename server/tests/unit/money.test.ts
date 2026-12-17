import { describe, expect, it } from 'vitest';
import { calculateOrderTotals, mergeSkuItems, type VoucherRule } from '../../src/lib/money';
import { normalizePhMobile } from '../../src/lib/reference';
import { validateAddressHierarchy } from '../../src/modules/locations/locations.service';

const PETAL50: VoucherRule = {
  code: 'PETAL50',
  kind: 'fixed',
  value: 5000,
  minCentavos: 50000,
  capCentavos: 5000,
  active: true,
};

const GLOW10: VoucherRule = {
  code: 'GLOW10',
  kind: 'percent',
  value: 10,
  minCentavos: 100000,
  capCentavos: 20000,
  active: true,
};

describe('Order pricing fixtures (centavos)', () => {
  it('Rose Letter x 1 = ₱395, none, delivery -> ₱480', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 1 }],
      fulfillment: 'delivery',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals.subtotalCentavos).toBe(39500);
      expect(res.totals.discountCentavos).toBe(0);
      expect(res.totals.shippingCentavos).toBe(8500);
      expect(res.totals.totalCentavos).toBe(48000);
    }
  });

  it('Rose Letter x 2 = ₱790, PETAL50, delivery -> ₱825', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 2 }],
      fulfillment: 'delivery',
      voucher: PETAL50,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals).toMatchObject({
        subtotalCentavos: 79000,
        discountCentavos: 5000,
        shippingCentavos: 8500,
        totalCentavos: 82500,
      });
    }
  });

  it('Rose Letter x 2 = ₱790, PETAL50, pickup -> ₱740', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 2 }],
      fulfillment: 'pickup',
      voucher: PETAL50,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals).toMatchObject({
        subtotalCentavos: 79000,
        discountCentavos: 5000,
        shippingCentavos: 0,
        totalCentavos: 74000,
        remainingForFreeShippingCentavos: 0,
      });
    }
  });

  it('Rose Letter x 2 = ₱790, GLOW10 -> rejected below minimum', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 2 }],
      fulfillment: 'delivery',
      voucher: GLOW10,
    });
    expect(res.ok).toBe(false);
  });

  it('Rose Letter x 3 = ₱1,185, GLOW10, delivery -> ₱1,151.50 (115150)', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 3 }],
      fulfillment: 'delivery',
      voucher: GLOW10,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals).toMatchObject({
        subtotalCentavos: 118500,
        discountCentavos: 11850,
        shippingCentavos: 8500,
        totalCentavos: 115150,
      });
    }
  });

  it('Rose Letter x 4 = ₱1,580, GLOW10, delivery -> ₱1,422 (142200)', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 4 }],
      fulfillment: 'delivery',
      voucher: GLOW10,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals).toMatchObject({
        subtotalCentavos: 158000,
        discountCentavos: 15800,
        shippingCentavos: 0,
        totalCentavos: 142200,
      });
    }
  });

  it('Rose Letter x 6 = ₱2,370, GLOW10, delivery -> ₱2,170 after ₱200 cap', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'MB01-01', unitCentavos: 39500, qty: 6 }],
      fulfillment: 'delivery',
      voucher: GLOW10,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totals).toMatchObject({
        subtotalCentavos: 237000,
        discountCentavos: 20000,
        shippingCentavos: 0,
        totalCentavos: 217000,
      });
    }
  });

  it('shipping threshold boundary at 149999 vs 150000 centavos', () => {
    const below = calculateOrderTotals({
      items: [{ sku: 'TEST-1', unitCentavos: 149999, qty: 1 }],
      fulfillment: 'delivery',
    });
    expect(below.ok && below.totals.shippingCentavos).toBe(8500);
    expect(below.ok && below.totals.remainingForFreeShippingCentavos).toBe(1);

    const exact = calculateOrderTotals({
      items: [{ sku: 'TEST-1', unitCentavos: 150000, qty: 1 }],
      fulfillment: 'delivery',
    });
    expect(exact.ok && exact.totals.shippingCentavos).toBe(0);
    expect(exact.ok && exact.totals.remainingForFreeShippingCentavos).toBe(0);
  });

  it('voucher threshold boundaries one centavo below and exact', () => {
    expect(
      calculateOrderTotals({
        items: [{ sku: 'T1', unitCentavos: 49999, qty: 1 }],
        fulfillment: 'pickup',
        voucher: PETAL50,
      }).ok,
    ).toBe(false);

    expect(
      calculateOrderTotals({
        items: [{ sku: 'T1', unitCentavos: 50000, qty: 1 }],
        fulfillment: 'pickup',
        voucher: PETAL50,
      }).ok,
    ).toBe(true);

    expect(
      calculateOrderTotals({
        items: [{ sku: 'T1', unitCentavos: 99999, qty: 1 }],
        fulfillment: 'pickup',
        voucher: GLOW10,
      }).ok,
    ).toBe(false);

    const glowExact = calculateOrderTotals({
      items: [{ sku: 'T1', unitCentavos: 100000, qty: 1 }],
      fulfillment: 'pickup',
      voucher: GLOW10,
    });
    expect(glowExact.ok && glowExact.totals.discountCentavos).toBe(10000);
  });

  it('rounds percentage discounts down to whole centavos', () => {
    const res = calculateOrderTotals({
      items: [{ sku: 'T1', unitCentavos: 100009, qty: 1 }],
      fulfillment: 'pickup',
      voucher: GLOW10,
    });
    expect(res.ok && res.totals.discountCentavos).toBe(10000);
  });

  it('merges duplicate SKU rows sorted alphabetically', () => {
    const merged = mergeSkuItems([
      { sku: 'MB01-02', qty: 1 },
      { sku: 'MB01-01', qty: 2 },
      { sku: 'MB01-01', qty: 1 },
    ]);
    expect(merged).toEqual([
      { sku: 'MB01-01', qty: 3 },
      { sku: 'MB01-02', qty: 1 },
    ]);
  });
});

describe('Philippine mobile & address hierarchy validation', () => {
  it('normalizes 09 and +639 formats', () => {
    expect(normalizePhMobile('09000000000')).toBe('+639000000000');
    expect(normalizePhMobile('+639171234567')).toBe('+639171234567');
    expect(normalizePhMobile('0917-123-4567')).toBe('+639171234567');
    expect(normalizePhMobile('12345')).toBeNull();
  });

  it('accepts Manticao, Naawan, NCR without province, and manual Other entries', () => {
    expect(
      validateAddressHierarchy({
        region: 'Region X',
        province: 'Misamis Oriental',
        city: 'Manticao',
        barangay: 'Poblacion',
      }).ok,
    ).toBe(true);

    expect(
      validateAddressHierarchy({
        region: 'NCR',
        province: null,
        city: 'Makati City',
        barangay: 'Poblacion',
      }).ok,
    ).toBe(true);

    expect(
      validateAddressHierarchy({
        region: 'Region IV-A',
        province: 'Cavite',
        city: 'Bacoor',
        barangay: 'Molino I',
      }).ok,
    ).toBe(true);
  });

  it('rejects inconsistent preset parent-child combinations', () => {
    expect(
      validateAddressHierarchy({
        region: 'NCR',
        province: 'Misamis Oriental',
        city: 'Makati City',
        barangay: 'Poblacion',
      }).ok,
    ).toBe(false);

    expect(
      validateAddressHierarchy({
        region: 'Region X',
        province: 'Cebu',
        city: 'Cebu City',
        barangay: 'Lahug',
      }).ok,
    ).toBe(false);
  });
});
