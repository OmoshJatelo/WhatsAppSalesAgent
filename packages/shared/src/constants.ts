import type { OrderStatus } from './types';

export const ORDER_STATUSES: OrderStatus[] = [
  'quoted',
  'awaiting_payment',
  'payment_claimed',
  'paid',
  'sent_to_seller',
  'dispatched',
  'delivered',
  'cancelled',
  'expired',
];

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  quoted: ['awaiting_payment', 'expired'],
  awaiting_payment: ['payment_claimed', 'paid', 'cancelled'],
  payment_claimed: ['paid', 'awaiting_payment'],
  paid: ['sent_to_seller'],
  sent_to_seller: ['dispatched'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
  expired: [],
};

export const MAX_QUANTITY = 20;
export const MAX_ITEMS = 10;
export const QUOTE_TTL_HOURS = 24;
export const MAX_DISCOUNT_PERCENT = 15;
export const MAX_STEPS = 6;

export const MPESA_CODE_REGEX = /^[A-Z0-9]{10}$/;