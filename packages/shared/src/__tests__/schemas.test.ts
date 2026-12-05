import { describe, it, expect } from 'vitest';
import {
  KesSchema,
  VariantSchema,
  ProductSchema,
  PublicProductSchema,
  QuoteItemSchema,
  QuoteSchema,
  OrderStatusSchema,
  OrderSchema,
  InboundMessageSchema,
  ToolCallSchema,
  ChatMessageSchema,
  LlmResponseSchema,
  ToolDefinitionSchema,
  SearchCatalogInputSchema,
  GetProductInputSchema,
  CreateQuoteInputSchema,
  RequestDiscountInputSchema,
  CreateOrderInputSchema,
  GetPaymentInstructionsInputSchema,
  SubmitPaymentClaimInputSchema,
  GetOrderStatusInputSchema,
  HandoffToHumanInputSchema,
} from '../schemas';
import { ORDER_STATUSES, ALLOWED_TRANSITIONS, MPESA_CODE_REGEX } from '../constants';

describe('KesSchema', () => {
  it('accepts valid integer', () => {
    expect(KesSchema.parse(1000)).toBe(1000);
  });
  it('rejects float', () => {
    expect(() => KesSchema.parse(1000.5)).toThrow();
  });
  it('rejects negative', () => {
    expect(() => KesSchema.parse(-1)).toThrow();
  });
});

describe('VariantSchema', () => {
  const valid = {
    id: 'v1',
    label: 'Large',
    priceKes: 3200,
    inStock: true,
    stockCount: 10,
  };
  it('accepts valid', () => {
    expect(VariantSchema.parse(valid)).toEqual(valid);
  });
  it('rejects negative price', () => {
    expect(() => VariantSchema.parse({ ...valid, priceKes: -1 })).toThrow();
  });
  it('rejects float price', () => {
    expect(() => VariantSchema.parse({ ...valid, priceKes: 3200.5 })).toThrow();
  });
});

describe('ProductSchema', () => {
  const valid = {
    id: 'p1',
    sellerId: 's1',
    name: 'Product',
    description: 'Desc',
    category: 'Cat',
    tags: ['tag1'],
    active: true,
    variants: [{ id: 'v1', label: 'L', priceKes: 1000, inStock: true }],
    supplierId: 'sup1',
    supplierCostKes: 500,
  };
  it('accepts valid', () => {
    expect(ProductSchema.parse(valid)).toEqual(valid);
  });
  it('accepts without optional fields', () => {
    const { supplierId, supplierCostKes, ...rest } = valid;
    expect(ProductSchema.parse(rest)).toEqual(rest);
  });
});

describe('PublicProductSchema', () => {
  const full = {
    id: 'p1',
    sellerId: 's1',
    name: 'Product',
    description: 'Desc',
    category: 'Cat',
    tags: ['tag1'],
    active: true,
    variants: [{ id: 'v1', label: 'L', priceKes: 1000, inStock: true }],
    supplierId: 'sup1',
    supplierCostKes: 500,
  };
  it('omits supplierId and supplierCostKes', () => {
    const parsed = PublicProductSchema.parse(full);
    expect(parsed).not.toHaveProperty('supplierId');
    expect(parsed).not.toHaveProperty('supplierCostKes');
    expect(parsed).toHaveProperty('id');
    expect(parsed).toHaveProperty('name');
  });
});

describe('QuoteItemSchema', () => {
  const valid = {
    productId: 'p1',
    variantId: 'v1',
    name: 'Product',
    variantLabel: 'Large',
    unitPriceKes: 3200,
    quantity: 2,
    lineTotalKes: 6400,
  };
  it('accepts valid', () => {
    expect(QuoteItemSchema.parse(valid)).toEqual(valid);
  });
  it('rejects quantity 0', () => {
    expect(() => QuoteItemSchema.parse({ ...valid, quantity: 0 })).toThrow();
  });
  it('rejects quantity 21', () => {
    expect(() => QuoteItemSchema.parse({ ...valid, quantity: 21 })).toThrow();
  });
  it('rejects quantity 1.5', () => {
    expect(() => QuoteItemSchema.parse({ ...valid, quantity: 1.5 })).toThrow();
  });
  it('rejects negative money', () => {
    expect(() => QuoteItemSchema.parse({ ...valid, unitPriceKes: -1 })).toThrow();
  });
  it('rejects float money', () => {
    expect(() => QuoteItemSchema.parse({ ...valid, unitPriceKes: 3200.5 })).toThrow();
  });
});

describe('QuoteSchema', () => {
  const valid = {
    id: 'q1',
    sellerId: 's1',
    customerId: 'c1',
    items: [
      {
        productId: 'p1',
        variantId: 'v1',
        name: 'Product',
        variantLabel: 'Large',
        unitPriceKes: 3200,
        quantity: 1,
        lineTotalKes: 3200,
      },
    ],
    subtotalKes: 3200,
    discountKes: 0,
    deliveryArea: 'CBD',
    deliveryFeeKes: 200,
    totalKes: 3400,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    status: 'open' as const,
  };
  it('accepts valid', () => {
    expect(QuoteSchema.parse(valid)).toEqual(valid);
  });
  it('rejects invalid status', () => {
    expect(() => QuoteSchema.parse({ ...valid, status: 'invalid' })).toThrow();
  });
  it('rejects empty items', () => {
    expect(() => QuoteSchema.parse({ ...valid, items: [] })).toThrow();
  });
  it('rejects >10 items', () => {
    const items = Array.from({ length: 11 }, (_, i) => ({
      ...valid.items[0],
      productId: `p${i}`,
    }));
    expect(() => QuoteSchema.parse({ ...valid, items })).toThrow();
  });
});

describe('OrderStatusSchema', () => {
  it('accepts all valid statuses', () => {
    ORDER_STATUSES.forEach((s) => {
      expect(OrderStatusSchema.parse(s)).toBe(s);
    });
  });
  it('rejects invalid', () => {
    expect(() => OrderStatusSchema.parse('invalid')).toThrow();
  });
});

describe('OrderSchema', () => {
  const valid = {
    id: 'o1',
    sellerId: 's1',
    customerId: 'c1',
    quoteId: 'q1',
    items: [
      {
        productId: 'p1',
        variantId: 'v1',
        name: 'Product',
        variantLabel: 'Large',
        unitPriceKes: 3200,
        quantity: 1,
        lineTotalKes: 3200,
      },
    ],
    totalKes: 3400,
    deliveryArea: 'CBD',
    status: 'quoted' as const,
    statusHistory: [
      { status: 'quoted' as const, at: new Date().toISOString(), by: 'agent' as const },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  it('accepts valid', () => {
    expect(OrderSchema.parse(valid)).toEqual(valid);
  });
  it('accepts with paymentClaim', () => {
    const withClaim = {
      ...valid,
      paymentClaim: { mpesaCode: 'ABC123DEF4', claimedAt: new Date().toISOString() },
    };
    expect(OrderSchema.parse(withClaim)).toEqual(withClaim);
  });
});

describe('InboundMessageSchema', () => {
  const valid = {
    id: 'm1',
    from: '+254712345678',
    sellerId: 's1',
    text: 'Hello',
    type: 'text' as const,
    timestamp: new Date().toISOString(),
  };
  it('accepts valid', () => {
    expect(InboundMessageSchema.parse(valid)).toEqual(valid);
  });
  it('accepts unsupported type', () => {
    expect(InboundMessageSchema.parse({ ...valid, type: 'unsupported' })).toEqual({
      ...valid,
      type: 'unsupported',
    });
  });
});

describe('ToolCallSchema', () => {
  const valid = { id: 'tc1', name: 'search_catalog', arguments: { query: 'shoes' } };
  it('accepts valid', () => {
    expect(ToolCallSchema.parse(valid)).toEqual(valid);
  });
});

describe('ChatMessageSchema', () => {
  it('accepts user message', () => {
    expect(ChatMessageSchema.parse({ role: 'user', content: 'hi' })).toEqual({
      role: 'user',
      content: 'hi',
    });
  });
  it('accepts assistant with toolCalls', () => {
    const msg = {
      role: 'assistant' as const,
      content: '',
      toolCalls: [{ id: 'tc1', name: 'search_catalog', arguments: {} }],
    };
    expect(ChatMessageSchema.parse(msg)).toEqual(msg);
  });
});

describe('LlmResponseSchema', () => {
  it('accepts minimal', () => {
    expect(LlmResponseSchema.parse({ text: 'hi', toolCalls: [] })).toEqual({
      text: 'hi',
      toolCalls: [],
    });
  });
  it('accepts with usage', () => {
    expect(
      LlmResponseSchema.parse({
        text: 'hi',
        toolCalls: [],
        usage: { inputTokens: 10, outputTokens: 5 },
      })
    ).toEqual({
      text: 'hi',
      toolCalls: [],
      usage: { inputTokens: 10, outputTokens: 5 },
    });
  });
});

describe('ToolDefinitionSchema', () => {
  const valid = {
    type: 'object' as const,
    properties: { query: { type: 'string' } },
    required: ['query'],
  };
  it('accepts valid', () => {
    expect(ToolDefinitionSchema.parse(valid)).toEqual(valid);
  });
  it('rejects type not object', () => {
    expect(() => ToolDefinitionSchema.parse({ ...valid, type: 'array' })).toThrow();
  });
});

describe('SearchCatalogInputSchema', () => {
  it('accepts valid', () => {
    expect(SearchCatalogInputSchema.parse({ query: 'shoes', limit: 3 })).toEqual({
      query: 'shoes',
      limit: 3,
    });
  });
  it('accepts without limit', () => {
    expect(SearchCatalogInputSchema.parse({ query: 'shoes' })).toEqual({ query: 'shoes' });
  });
  it('rejects empty query', () => {
    expect(() => SearchCatalogInputSchema.parse({ query: '' })).toThrow();
  });
  it('rejects query >80 chars', () => {
    expect(() => SearchCatalogInputSchema.parse({ query: 'a'.repeat(81) })).toThrow();
  });
  it('rejects limit 0', () => {
    expect(() => SearchCatalogInputSchema.parse({ query: 'x', limit: 0 })).toThrow();
  });
  it('rejects limit 6', () => {
    expect(() => SearchCatalogInputSchema.parse({ query: 'x', limit: 6 })).toThrow();
  });
});

describe('GetProductInputSchema', () => {
  it('accepts valid', () => {
    expect(GetProductInputSchema.parse({ productId: 'p1' })).toEqual({ productId: 'p1' });
  });
});

describe('CreateQuoteInputSchema', () => {
  const valid = {
    items: [{ productId: 'p1', variantId: 'v1', quantity: 2 }],
    deliveryArea: 'CBD',
  };
  it('accepts valid', () => {
    expect(CreateQuoteInputSchema.parse(valid)).toEqual(valid);
  });
  it('rejects empty items', () => {
    expect(() => CreateQuoteInputSchema.parse({ ...valid, items: [] })).toThrow();
  });
  it('rejects >10 items', () => {
    const items = Array.from({ length: 11 }, (_, i) => ({
      productId: `p${i}`,
      variantId: 'v1',
      quantity: 1,
    }));
    expect(() => CreateQuoteInputSchema.parse({ ...valid, items })).toThrow();
  });
  it('rejects quantity 0', () => {
    expect(() => CreateQuoteInputSchema.parse({ ...valid, items: [{ ...valid.items[0], quantity: 0 }] })).toThrow();
  });
  it('rejects quantity 21', () => {
    expect(() => CreateQuoteInputSchema.parse({ ...valid, items: [{ ...valid.items[0], quantity: 21 }] })).toThrow();
  });
  it('rejects quantity 1.5', () => {
    expect(() => CreateQuoteInputSchema.parse({ ...valid, items: [{ ...valid.items[0], quantity: 1.5 }] })).toThrow();
  });
});

describe('RequestDiscountInputSchema', () => {
  it('accepts valid', () => {
    expect(RequestDiscountInputSchema.parse({ quoteId: 'q1' })).toEqual({ quoteId: 'q1' });
  });
});

describe('CreateOrderInputSchema', () => {
  it('accepts valid', () => {
    expect(CreateOrderInputSchema.parse({ quoteId: 'q1' })).toEqual({ quoteId: 'q1' });
  });
});

describe('GetPaymentInstructionsInputSchema', () => {
  it('accepts valid', () => {
    expect(GetPaymentInstructionsInputSchema.parse({ orderId: 'o1' })).toEqual({ orderId: 'o1' });
  });
});

describe('SubmitPaymentClaimInputSchema', () => {
  it('accepts valid', () => {
    expect(SubmitPaymentClaimInputSchema.parse({ orderId: 'o1', mpesaCode: 'ABC123DEF4' })).toEqual({
      orderId: 'o1',
      mpesaCode: 'ABC123DEF4',
    });
  });
});

describe('GetOrderStatusInputSchema', () => {
  it('accepts with orderId', () => {
    expect(GetOrderStatusInputSchema.parse({ orderId: 'o1' })).toEqual({ orderId: 'o1' });
  });
  it('accepts without orderId', () => {
    expect(GetOrderStatusInputSchema.parse({})).toEqual({});
  });
});

describe('HandoffToHumanInputSchema', () => {
  it('accepts valid', () => {
    expect(
      HandoffToHumanInputSchema.parse({ reason: 'complaint', summary: 'customer upset' })
    ).toEqual({ reason: 'complaint', summary: 'customer upset' });
  });
});

describe('MPESA_CODE_REGEX', () => {
  it('accepts valid code', () => {
    expect(MPESA_CODE_REGEX.test('QK12ABC34D')).toBe(true);
  });
  it('rejects lowercase', () => {
    expect(MPESA_CODE_REGEX.test('qk12abc34d')).toBe(false);
  });
  it('rejects 9 chars', () => {
    expect(MPESA_CODE_REGEX.test('QK12ABC34')).toBe(false);
  });
  it('rejects 11 chars', () => {
    expect(MPESA_CODE_REGEX.test('QK12ABC34DE')).toBe(false);
  });
});

describe('ALLOWED_TRANSITIONS', () => {
  it('has every status as a key', () => {
    ORDER_STATUSES.forEach((status) => {
      expect(ALLOWED_TRANSITIONS).toHaveProperty(status);
    });
  });

  const allowedTransitions: [OrderStatus, OrderStatus][] = [
    ['quoted', 'awaiting_payment'],
    ['quoted', 'expired'],
    ['awaiting_payment', 'payment_claimed'],
    ['awaiting_payment', 'paid'],
    ['awaiting_payment', 'cancelled'],
    ['payment_claimed', 'paid'],
    ['payment_claimed', 'awaiting_payment'],
    ['paid', 'sent_to_seller'],
    ['sent_to_seller', 'dispatched'],
    ['dispatched', 'delivered'],
  ];

  const disallowedTransitions: [OrderStatus, OrderStatus][] = [
    ['quoted', 'paid'],
    ['quoted', 'payment_claimed'],
    ['quoted', 'sent_to_seller'],
    ['quoted', 'dispatched'],
    ['quoted', 'delivered'],
    ['quoted', 'cancelled'],
    ['awaiting_payment', 'quoted'],
    ['awaiting_payment', 'sent_to_seller'],
    ['awaiting_payment', 'dispatched'],
    ['awaiting_payment', 'delivered'],
    ['awaiting_payment', 'expired'],
    ['payment_claimed', 'quoted'],
    ['payment_claimed', 'sent_to_seller'],
    ['payment_claimed', 'dispatched'],
    ['payment_claimed', 'delivered'],
    ['payment_claimed', 'cancelled'],
    ['payment_claimed', 'expired'],
    ['paid', 'quoted'],
    ['paid', 'awaiting_payment'],
    ['paid', 'payment_claimed'],
    ['paid', 'dispatched'],
    ['paid', 'delivered'],
    ['paid', 'cancelled'],
    ['paid', 'expired'],
    ['sent_to_seller', 'quoted'],
    ['sent_to_seller', 'awaiting_payment'],
    ['sent_to_seller', 'payment_claimed'],
    ['sent_to_seller', 'paid'],
    ['sent_to_seller', 'delivered'],
    ['sent_to_seller', 'cancelled'],
    ['sent_to_seller', 'expired'],
    ['dispatched', 'quoted'],
    ['dispatched', 'awaiting_payment'],
    ['dispatched', 'payment_claimed'],
    ['dispatched', 'paid'],
    ['dispatched', 'sent_to_seller'],
    ['dispatched', 'cancelled'],
    ['dispatched', 'expired'],
    ['delivered', 'quoted'],
    ['delivered', 'awaiting_payment'],
    ['delivered', 'payment_claimed'],
    ['delivered', 'paid'],
    ['delivered', 'sent_to_seller'],
    ['delivered', 'dispatched'],
    ['delivered', 'cancelled'],
    ['delivered', 'expired'],
    ['cancelled', 'quoted'],
    ['cancelled', 'awaiting_payment'],
    ['cancelled', 'payment_claimed'],
    ['cancelled', 'paid'],
    ['cancelled', 'sent_to_seller'],
    ['cancelled', 'dispatched'],
    ['cancelled', 'delivered'],
    ['cancelled', 'expired'],
    ['expired', 'quoted'],
    ['expired', 'awaiting_payment'],
    ['expired', 'payment_claimed'],
    ['expired', 'paid'],
    ['expired', 'sent_to_seller'],
    ['expired', 'dispatched'],
    ['expired', 'delivered'],
    ['expired', 'cancelled'],
  ];

  allowedTransitions.forEach(([from, to]) => {
    it(`allows ${from} -> ${to}`, () => {
      expect(ALLOWED_TRANSITIONS[from]).toContain(to);
    });
  });

  disallowedTransitions.slice(0, 8).forEach(([from, to]) => {
    it(`disallows ${from} -> ${to}`, () => {
      expect(ALLOWED_TRANSITIONS[from]).not.toContain(to);
    });
  });
});