import type { z } from 'zod';
import type {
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
} from './schemas';

export type Kes = number;

export type Variant = z.infer<typeof VariantSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type PublicProduct = z.infer<typeof PublicProductSchema>;
export type QuoteItem = z.infer<typeof QuoteItemSchema>;
export type Quote = z.infer<typeof QuoteSchema>;
export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type InboundMessage = z.infer<typeof InboundMessageSchema>;
export type ToolCall = z.infer<typeof ToolCallSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type LlmResponse = z.infer<typeof LlmResponseSchema>;
export type ToolDefinition = z.infer<typeof ToolDefinitionSchema>;

export type SearchCatalogInput = z.infer<typeof SearchCatalogInputSchema>;
export type GetProductInput = z.infer<typeof GetProductInputSchema>;
export type CreateQuoteInput = z.infer<typeof CreateQuoteInputSchema>;
export type RequestDiscountInput = z.infer<typeof RequestDiscountInputSchema>;
export type CreateOrderInput = z.infer<typeof CreateOrderInputSchema>;
export type GetPaymentInstructionsInput = z.infer<typeof GetPaymentInstructionsInputSchema>;
export type SubmitPaymentClaimInput = z.infer<typeof SubmitPaymentClaimInputSchema>;
export type GetOrderStatusInput = z.infer<typeof GetOrderStatusInputSchema>;
export type HandoffToHumanInput = z.infer<typeof HandoffToHumanInputSchema>;

export type ToolErrorCode =
  | 'NOT_FOUND'
  | 'OUT_OF_STOCK'
  | 'INVALID_INPUT'
  | 'NOT_ALLOWED'
  | 'WRONG_STATE'
  | 'QUOTE_EXPIRED'
  | 'DUPLICATE_CODE';

export interface ToolContext {
  sellerId: string;
  customerId: string;
  traceId: string;
}

export type ToolResult<O> =
  | { ok: true; data: O }
  | { ok: false; error: { code: ToolErrorCode; message: string } };

export interface LlmProvider {
  name: string;
  generate: (_input: {
    system: string;
    messages: ChatMessage[];
    tools: ToolDefinition[];
    temperature?: number;
  }) => Promise<LlmResponse>;
}

export interface Tool<I, O> {
  definition: ToolDefinition;
  schema: z.ZodType<I>;
  run: (_input: I, _ctx: ToolContext) => Promise<ToolResult<O>>;
}