import { z } from 'zod';

export const KesSchema = z.number().int().nonnegative();

export const VariantSchema = z.object({
  id: z.string(),
  label: z.string(),
  priceKes: KesSchema,
  inStock: z.boolean(),
  stockCount: z.number().int().nonnegative().optional(),
});

export const ProductSchema = z.object({
  id: z.string(),
  sellerId: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  tags: z.array(z.string()),
  imageUrl: z.string().url().optional(),
  active: z.boolean(),
  variants: z.array(VariantSchema),
  supplierId: z.string().optional(),
  supplierCostKes: KesSchema.optional(),
});

export const PublicProductSchema = ProductSchema.omit({ supplierId: true, supplierCostKes: true });

export const QuoteItemSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  name: z.string(),
  variantLabel: z.string(),
  unitPriceKes: KesSchema,
  quantity: z.number().int().min(1).max(20),
  lineTotalKes: KesSchema,
});

export const QuoteSchema = z.object({
  id: z.string(),
  sellerId: z.string(),
  customerId: z.string(),
  items: z.array(QuoteItemSchema).min(1).max(10),
  subtotalKes: KesSchema,
  discountKes: KesSchema,
  deliveryArea: z.string(),
  deliveryFeeKes: KesSchema,
  totalKes: KesSchema,
  expiresAt: z.string().datetime({ offset: true }),
  status: z.enum(['open', 'accepted', 'expired']),
});

export const OrderStatusSchema = z.enum([
  'quoted',
  'awaiting_payment',
  'payment_claimed',
  'paid',
  'sent_to_seller',
  'dispatched',
  'delivered',
  'cancelled',
  'expired',
]);

export const OrderSchema = z.object({
  id: z.string(),
  sellerId: z.string(),
  customerId: z.string(),
  quoteId: z.string(),
  items: z.array(QuoteItemSchema),
  totalKes: KesSchema,
  deliveryArea: z.string(),
  status: OrderStatusSchema,
  paymentClaim: z
    .object({
      mpesaCode: z.string(),
      claimedAt: z.string().datetime({ offset: true }),
    })
    .optional(),
  statusHistory: z.array(
    z.object({
      status: OrderStatusSchema,
      at: z.string().datetime({ offset: true }),
      by: z.enum(['agent', 'seller', 'system', 'daraja']),
    })
  ),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export const InboundMessageSchema = z.object({
  id: z.string(),
  from: z.string(),
  sellerId: z.string(),
  text: z.string(),
  type: z.enum(['text', 'unsupported']),
  timestamp: z.string().datetime({ offset: true }),
});

export const ToolCallSchema = z.object({
  id: z.string(),
  name: z.string(),
  arguments: z.unknown(),
});

export const ChatMessageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant', 'tool']),
  content: z.string(),
  toolCalls: z.array(ToolCallSchema).optional(),
  toolCallId: z.string().optional(),
});

export const LlmResponseSchema = z.object({
  text: z.string(),
  toolCalls: z.array(ToolCallSchema),
  usage: z
    .object({
      inputTokens: z.number().int().nonnegative(),
      outputTokens: z.number().int().nonnegative(),
    })
    .optional(),
});

export const ToolDefinitionSchema = z
  .object({
    type: z.literal('object'),
    properties: z.record(z.string(), z.unknown()),
    required: z.array(z.string()).optional(),
  })
  .passthrough();

export const SearchCatalogInputSchema = z.object({
  query: z.string().min(1).max(80),
  limit: z.number().int().min(1).max(5).optional(),
});

export const GetProductInputSchema = z.object({
  productId: z.string(),
});

export const CreateQuoteInputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        variantId: z.string(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1)
    .max(10),
  deliveryArea: z.string(),
});

export const RequestDiscountInputSchema = z.object({
  quoteId: z.string(),
});

export const CreateOrderInputSchema = z.object({
  quoteId: z.string(),
});

export const GetPaymentInstructionsInputSchema = z.object({
  orderId: z.string(),
});

export const SubmitPaymentClaimInputSchema = z.object({
  orderId: z.string(),
  mpesaCode: z.string(),
});

export const GetOrderStatusInputSchema = z.object({
  orderId: z.string().optional(),
});

export const HandoffToHumanInputSchema = z.object({
  reason: z.string(),
  summary: z.string(),
});

