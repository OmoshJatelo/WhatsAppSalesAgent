import { describe, it, expect, vi } from 'vitest';
import {
  computeQuote,
  computeDiscountKes,
  isQuoteExpired,
  type PricingLine,
  type DeliveryZone,
  type DiscountRule,
  type SellerPricingConfig,
  type QuotePricing,
} from '../domain/pricing.service';
import { MAX_QUANTITY, MAX_ITEMS, QUOTE_TTL_HOURS, MAX_DISCOUNT_PERCENT } from '@wa-sales-agent/shared';
import type { Variant } from '@wa-sales-agent/shared';

const makeVariant = (overrides: Partial<Variant> = {}): Variant => ({
  id: 'v1',
  label: 'Default',
  priceKes: 1000,
  inStock: true,
  stockCount: 100,
  ...overrides,
});

const makeLine = (overrides: Partial<PricingLine> = {}): PricingLine => ({
  product: { id: 'p1', name: 'Product 1' },
  variant: makeVariant(),
  quantity: 1,
  ...overrides,
});

const makeConfig = (overrides: Partial<SellerPricingConfig> = {}): SellerPricingConfig => ({
  deliveryZones: [
    { name: 'CBD', feeKes: 200 },
    { name: 'Westlands', feeKes: 300 },
  ],
  discountRules: [],
  ...overrides,
});

describe('pricing.service', () => {
  describe('computeQuote', () => {
    const now = new Date('2024-01-15T10:00:00.000Z');

    it('returns 3,400 for 1 item at 3,200, CBD fee 200, no rules', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 3200 }), quantity: 1 },
      ];
      const config = makeConfig();
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.subtotalKes).toBe(3200);
        expect(result.data.discountKes).toBe(0);
        expect(result.data.deliveryFeeKes).toBe(200);
        expect(result.data.totalKes).toBe(3400);
      }
    });

    it('returns 6,280 for 2 items at 3,200, CBD fee 200, rule minQty 2 at 5%', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 3200 }), quantity: 2 },
      ];
      const config = makeConfig({
        discountRules: [{ minQuantity: 2, percent: 5 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.subtotalKes).toBe(6400);
        expect(result.data.discountKes).toBe(320);
        expect(result.data.deliveryFeeKes).toBe(200);
        expect(result.data.totalKes).toBe(6280);
      }
    });

    it('returns 2,698 for 3 items at 999, no delivery fee, rule minQty 3 at 10%', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 999 }), quantity: 3 },
      ];
      const config = makeConfig({
        deliveryZones: [{ name: 'Free', feeKes: 0 }],
        discountRules: [{ minQuantity: 3, percent: 10 }],
      });
      const result = computeQuote(lines, 'Free', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.subtotalKes).toBe(2997);
        expect(result.data.discountKes).toBe(299);
        expect(result.data.deliveryFeeKes).toBe(0);
        expect(result.data.totalKes).toBe(2698);
      }
    });

    it('rejects quantity 0 with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant(), quantity: 0 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects quantity 21 with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant(), quantity: 21 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects quantity 1.5 with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant(), quantity: 1.5 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects zero lines with INVALID_INPUT', () => {
      const result = computeQuote([], 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects 11 lines with INVALID_INPUT', () => {
      const lines: PricingLine[] = Array.from({ length: 11 }, (_, i) =>
        makeLine({ product: { id: `p${i}`, name: `Product ${i}` } })
      );
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects unknown delivery area with NOT_FOUND listing valid zones', () => {
      const lines: PricingLine[] = [makeLine()];
      const config = makeConfig({
        deliveryZones: [{ name: 'CBD', feeKes: 200 }, { name: 'Westlands', feeKes: 300 }],
      });
      const result = computeQuote(lines, 'Unknown', config, now);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toContain('CBD');
        expect(result.error.message).toContain('Westlands');
      }
    });

    it('matches delivery area case-insensitively and with trimmed spaces', () => {
      const lines: PricingLine[] = [makeLine()];
      const config = makeConfig({
        deliveryZones: [{ name: 'CBD', feeKes: 200 }],
      });
      const result = computeQuote(lines, '  cbd  ', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.deliveryFeeKes).toBe(200);
    });

    it('rejects out of stock by flag with OUT_OF_STOCK', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ inStock: false }), quantity: 1 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('OUT_OF_STOCK');
        expect(result.error.message).toContain('Product 1');
      }
    });

    it('rejects out of stock by stockCount lower than quantity with OUT_OF_STOCK', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ stockCount: 2 }), quantity: 3 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('OUT_OF_STOCK');
        expect(result.error.message).toContain('Product 1');
      }
    });

    it('rejects negative price with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: -100 }), quantity: 1 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects float price with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 100.5 }), quantity: 1 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('applies the better discount rule when two rules are applicable', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 5 },
      ];
      const config = makeConfig({
        discountRules: [
          { minQuantity: 3, percent: 5 },
          { minQuantity: 5, percent: 10 },
        ],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.discountKes).toBe(500); // 10% of 5000
      }
    });

    it('caps discount percent at MAX_DISCOUNT_PERCENT (15)', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 10 },
      ];
      const config = makeConfig({
        discountRules: [{ minQuantity: 5, percent: 50 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.discountKes).toBe(1500); // 15% of 10000, not 50%
      }
    });

    it('does not apply rule with minQuantity above total quantity', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 3 },
      ];
      const config = makeConfig({
        discountRules: [{ minQuantity: 5, percent: 10 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.discountKes).toBe(0);
      }
    });

    it('merges duplicate product+variant lines by adding quantities', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 2 },
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 3 },
      ];
      const config = makeConfig();
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.items).toHaveLength(1);
        expect(result.data.items[0].quantity).toBe(5);
        expect(result.data.subtotalKes).toBe(5000);
      }
    });

    it('rejects merged quantity over MAX_QUANTITY with INVALID_INPUT', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 15 },
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 10 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('floors discount calculation (999 * 10% = 99, not 100)', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 999 }), quantity: 1 },
      ];
      const config = makeConfig({
        discountRules: [{ minQuantity: 1, percent: 10 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.discountKes).toBe(99);
      }
    });

    it('sets expiresAt exactly QUOTE_TTL_HOURS hours after now', () => {
      const lines: PricingLine[] = [makeLine()];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        const expiresAt = new Date(result.data.expiresAt);
        const expected = new Date(now.getTime() + QUOTE_TTL_HOURS * 60 * 60 * 1000);
        expect(expiresAt.getTime()).toBe(expected.getTime());
      }
    });

    it('returns all numeric fields as integers', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 3200 }), quantity: 2 },
      ];
      const config = makeConfig({
        discountRules: [{ minQuantity: 2, percent: 5 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        const data = result.data;
        expect(Number.isInteger(data.subtotalKes)).toBe(true);
        expect(Number.isInteger(data.discountKes)).toBe(true);
        expect(Number.isInteger(data.deliveryFeeKes)).toBe(true);
        expect(Number.isInteger(data.totalKes)).toBe(true);
        data.items.forEach((item) => {
          expect(Number.isInteger(item.unitPriceKes)).toBe(true);
          expect(Number.isInteger(item.quantity)).toBe(true);
          expect(Number.isInteger(item.lineTotalKes)).toBe(true);
        });
      }
    });

    it('does not mutate input lines array', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 2 },
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 1000 }), quantity: 3 },
      ];
      const originalLength = lines.length;
      const originalQuantities = lines.map((l) => l.quantity);
      computeQuote(lines, 'CBD', makeConfig(), now);
      expect(lines.length).toBe(originalLength);
      expect(lines.map((l) => l.quantity)).toEqual(originalQuantities);
    });

    it('does not mutate input config', () => {
      const config: SellerPricingConfig = {
        deliveryZones: [{ name: 'CBD', feeKes: 200 }],
        discountRules: [{ minQuantity: 2, percent: 5 }],
      };
      const originalZones = config.deliveryZones.map((z) => ({ ...z }));
      const originalRules = config.discountRules.map((r) => ({ ...r }));
      computeQuote([makeLine()], 'CBD', config, now);
      expect(config.deliveryZones).toEqual(originalZones);
      expect(config.discountRules).toEqual(originalRules);
    });

    it('does not mutate input now date', () => {
      const nowCopy = new Date(now.getTime());
      computeQuote([makeLine()], 'CBD', makeConfig(), now);
      expect(now.getTime()).toBe(nowCopy.getTime());
    });

    it('totalKes never below 0', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ priceKes: 100 }), quantity: 1 },
      ];
      const config = makeConfig({
        deliveryZones: [{ name: 'Free', feeKes: 0 }],
        discountRules: [{ minQuantity: 1, percent: 15 }],
      });
      const result = computeQuote(lines, 'Free', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.totalKes).toBeGreaterThanOrEqual(0);
      }
    });

    // Defect 1: stockCount check after merge
    it('rejects merged quantity exceeding stockCount with OUT_OF_STOCK', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ stockCount: 8 }), quantity: 5 },
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ stockCount: 8 }), quantity: 5 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('OUT_OF_STOCK');
        expect(result.error.message).toContain('Product 1');
      }
    });

    it('allows merged quantity equal to stockCount', () => {
      const lines: PricingLine[] = [
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ stockCount: 10 }), quantity: 5 },
        { product: { id: 'p1', name: 'Product 1' }, variant: makeVariant({ stockCount: 10 }), quantity: 5 },
      ];
      const result = computeQuote(lines, 'CBD', makeConfig(), now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.items).toHaveLength(1);
        expect(result.data.items[0].quantity).toBe(10);
      }
    });

    // Defect 3: chosen zone fee validation
    it('rejects chosen zone with float feeKes with INVALID_INPUT', () => {
      const lines: PricingLine[] = [makeLine()];
      const config = makeConfig({
        deliveryZones: [{ name: 'CBD', feeKes: 200.5 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('rejects chosen zone with negative feeKes with INVALID_INPUT', () => {
      const lines: PricingLine[] = [makeLine()];
      const config = makeConfig({
        deliveryZones: [{ name: 'CBD', feeKes: -50 }],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT');
    });

    it('succeeds for valid zone even when another zone has bad fee', () => {
      const lines: PricingLine[] = [makeLine()];
      const config = makeConfig({
        deliveryZones: [
          { name: 'CBD', feeKes: 200 },
          { name: 'Westlands', feeKes: -100 },
        ],
      });
      const result = computeQuote(lines, 'CBD', config, now);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.deliveryFeeKes).toBe(200);
      }
    });
  });

  describe('computeDiscountKes', () => {
    it('returns 0 when no rules apply', () => {
      const result = computeDiscountKes(1000, 1, []);
      expect(result).toBe(0);
    });

    it('returns 0 when minQuantity not met', () => {
      const result = computeDiscountKes(1000, 1, [{ minQuantity: 2, percent: 10 }]);
      expect(result).toBe(0);
    });

    it('applies single best applicable rule', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 3, percent: 5 },
        { minQuantity: 5, percent: 10 },
      ]);
      expect(result).toBe(100); // 10% of 1000
    });

    it('caps percent at MAX_DISCOUNT_PERCENT', () => {
      const result = computeDiscountKes(1000, 10, [{ minQuantity: 5, percent: 50 }]);
      expect(result).toBe(150); // 15% of 1000
    });

    it('floors percent at 0', () => {
      const result = computeDiscountKes(1000, 10, [{ minQuantity: 5, percent: -10 }]);
      expect(result).toBe(0);
    });

    it('floors discount calculation', () => {
      const result = computeDiscountKes(999, 1, [{ minQuantity: 1, percent: 10 }]);
      expect(result).toBe(99);
    });
  });

  describe('isQuoteExpired', () => {
    const baseTime = new Date('2024-01-15T10:00:00.000Z');
    const expiresAt = new Date(baseTime.getTime() + QUOTE_TTL_HOURS * 60 * 60 * 1000).toISOString();

    it('returns true at exactly expiresAt', () => {
      expect(isQuoteExpired(expiresAt, new Date(expiresAt))).toBe(true);
    });

    it('returns true after expiresAt', () => {
      const after = new Date(new Date(expiresAt).getTime() + 1);
      expect(isQuoteExpired(expiresAt, after)).toBe(true);
    });

    it('returns false one millisecond before expiresAt', () => {
      const before = new Date(new Date(expiresAt).getTime() - 1);
      expect(isQuoteExpired(expiresAt, before)).toBe(false);
    });

    it('returns false well before expiresAt', () => {
      expect(isQuoteExpired(expiresAt, baseTime)).toBe(false);
    });

    // Defect 2: fails open - invalid/empty expiresAt counts as expired
    it('returns true for empty expiresAt string', () => {
      expect(isQuoteExpired('', baseTime)).toBe(true);
    });

    it('returns true for unparseable expiresAt string', () => {
      expect(isQuoteExpired('not a date', baseTime)).toBe(true);
    });
  });

  describe('computeDiscountKes - Defect 3: rule validation', () => {
    it('ignores rule with NaN percent', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 3, percent: NaN },
        { minQuantity: 5, percent: 10 },
      ]);
      expect(result).toBe(100); // 10% of 1000 from valid rule
    });

    it('ignores rule with minQuantity 0', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 0, percent: 10 },
        { minQuantity: 5, percent: 5 },
      ]);
      expect(result).toBe(50); // 5% of 1000 from valid rule
    });

    it('ignores rule with minQuantity 1.5', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 1.5, percent: 10 },
        { minQuantity: 5, percent: 5 },
      ]);
      expect(result).toBe(50); // 5% of 1000 from valid rule
    });

    it('ignores rule with percent Infinity', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 3, percent: Infinity },
        { minQuantity: 5, percent: 10 },
      ]);
      expect(result).toBe(100);
    });

    it('ignores rule with percent -Infinity', () => {
      const result = computeDiscountKes(1000, 5, [
        { minQuantity: 3, percent: -Infinity },
        { minQuantity: 5, percent: 10 },
      ]);
      expect(result).toBe(100);
    });
  });
});
