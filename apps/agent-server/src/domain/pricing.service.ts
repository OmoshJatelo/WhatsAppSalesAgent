import { MAX_QUANTITY, MAX_ITEMS, QUOTE_TTL_HOURS, MAX_DISCOUNT_PERCENT } from '@wa-sales-agent/shared';
import type { Variant, QuoteItem, Kes } from '@wa-sales-agent/shared';

export type PricingLine = {
  product: { id: string; name: string };
  variant: Variant;
  quantity: number;
};

export type DeliveryZone = {
  name: string;
  feeKes: number;
};

export type DiscountRule = {
  minQuantity: number;
  percent: number;
};

export type SellerPricingConfig = {
  deliveryZones: DeliveryZone[];
  discountRules: DiscountRule[];
};

export type PricingError = {
  code: 'INVALID_INPUT' | 'NOT_FOUND' | 'OUT_OF_STOCK';
  message: string;
};

export type QuotePricing = {
  items: QuoteItem[];
  subtotalKes: Kes;
  discountKes: Kes;
  deliveryArea: string;
  deliveryFeeKes: Kes;
  totalKes: Kes;
  expiresAt: string;
};

function validateQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
}

function validatePriceKes(priceKes: number): boolean {
  return Number.isInteger(priceKes) && priceKes >= 0;
}

function findDeliveryZone(area: string, zones: DeliveryZone[]): DeliveryZone | undefined {
  const normalizedArea = area.trim().toLowerCase();
  return zones.find((zone) => zone.name.trim().toLowerCase() === normalizedArea);
}

function validateFeeKes(feeKes: number): boolean {
  return Number.isInteger(feeKes) && feeKes >= 0;
}

function validateDiscountRule(rule: DiscountRule): boolean {
  return Number.isInteger(rule.minQuantity) && rule.minQuantity >= 1 && Number.isFinite(rule.percent);
}

export function computeDiscountKes(subtotalKes: number, totalQuantity: number, rules: DiscountRule[]): number {
  let bestDiscount = 0;

  for (const rule of rules) {
    if (!validateDiscountRule(rule)) {
      continue;
    }
    if (rule.minQuantity <= totalQuantity) {
      const cappedPercent = Math.min(Math.max(rule.percent, 0), MAX_DISCOUNT_PERCENT);
      const discount = Math.floor(subtotalKes * cappedPercent / 100);
      if (discount > bestDiscount) {
        bestDiscount = discount;
      }
    }
  }

  return bestDiscount;
}

export function isQuoteExpired(expiresAt: string, now: Date): boolean {
  const expires = new Date(expiresAt);
  if (Number.isNaN(expires.getTime())) {
    return true;
  }
  return now >= expires;
}

export function computeQuote(
  lines: PricingLine[],
  deliveryArea: string,
  config: SellerPricingConfig,
  now: Date
): { ok: true; data: QuotePricing } | { ok: false; error: PricingError } {
  // Validate line count
  if (lines.length < 1 || lines.length > MAX_ITEMS) {
    return {
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: `Number of items must be between 1 and ${MAX_ITEMS}`,
      },
    };
  }

  // Validate and merge duplicate lines
  const mergedLines = new Map<string, PricingLine>();

  for (const line of lines) {
    // Validate quantity
    if (!validateQuantity(line.quantity)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_INPUT',
          message: `Quantity must be an integer between 1 and ${MAX_QUANTITY}`,
        },
      };
    }

    // Validate price
    if (!validatePriceKes(line.variant.priceKes)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_INPUT',
          message: `Variant price must be a non-negative integer`,
        },
      };
    }

    // Check inStock flag per line (can stay per line as per spec)
    if (!line.variant.inStock) {
      return {
        ok: false,
        error: {
          code: 'OUT_OF_STOCK',
          message: `Product "${line.product.name}" variant "${line.variant.label}" is out of stock`,
        },
      };
    }

    const key = `${line.product.id}:${line.variant.id}`;
    const existing = mergedLines.get(key);

    if (existing) {
      mergedLines.set(key, {
        ...existing,
        quantity: existing.quantity + line.quantity,
      });
    } else {
      mergedLines.set(key, { ...line });
    }
  }

  // Validate merged quantities and check stockCount against merged quantity
  for (const [, line] of mergedLines) {
    if (!validateQuantity(line.quantity)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_INPUT',
          message: `Merged quantity for product "${line.product.name}" variant "${line.variant.label}" exceeds ${MAX_QUANTITY}`,
        },
      };
    }

    // Check stockCount against merged quantity
    if (line.variant.stockCount !== undefined && line.variant.stockCount < line.quantity) {
      return {
        ok: false,
        error: {
          code: 'OUT_OF_STOCK',
          message: `Product "${line.product.name}" variant "${line.variant.label}" has insufficient stock (${line.variant.stockCount} available)`,
        },
      };
    }
  }

  const mergedLinesArray = Array.from(mergedLines.values());

  // Find delivery zone
  const zone = findDeliveryZone(deliveryArea, config.deliveryZones);
  if (!zone) {
    const validZones = config.deliveryZones.map((z) => z.name).join(', ');
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: `Unknown delivery area. Valid zones: ${validZones}`,
      },
    };
  }

  // Validate chosen zone feeKes
  if (!validateFeeKes(zone.feeKes)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: `Delivery fee must be a non-negative integer`,
      },
    };
  }

  // Calculate subtotal
  let subtotalKes = 0;
  const items: QuoteItem[] = [];

  for (const line of mergedLinesArray) {
    const lineTotalKes = line.variant.priceKes * line.quantity;
    subtotalKes += lineTotalKes;
    items.push({
      productId: line.product.id,
      variantId: line.variant.id,
      name: line.product.name,
      variantLabel: line.variant.label,
      unitPriceKes: line.variant.priceKes,
      quantity: line.quantity,
      lineTotalKes,
    });
  }

  // Calculate total quantity for discount
  const totalQuantity = mergedLinesArray.reduce((sum, line) => sum + line.quantity, 0);

  // Calculate discount
  const discountKes = computeDiscountKes(subtotalKes, totalQuantity, config.discountRules);

  // Calculate total
  const deliveryFeeKes = zone.feeKes;
  const totalKes = Math.max(0, subtotalKes - discountKes + deliveryFeeKes);

  // Calculate expiry
  const expiresAt = new Date(now.getTime() + QUOTE_TTL_HOURS * 60 * 60 * 1000).toISOString();

  return {
    ok: true,
    data: {
      items,
      subtotalKes,
      discountKes,
      deliveryArea: zone.name,
      deliveryFeeKes,
      totalKes,
      expiresAt,
    },
  };
}
