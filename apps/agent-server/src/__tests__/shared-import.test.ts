import { describe, it, expect } from 'vitest';
import { MAX_QUANTITY, MPESA_CODE_REGEX, ORDER_STATUSES } from '@wa-sales-agent/shared';

describe('shared package import', () => {
  it('imports MAX_QUANTITY constant', () => {
    expect(MAX_QUANTITY).toBe(20);
  });

  it('imports MPESA_CODE_REGEX constant', () => {
    expect(MPESA_CODE_REGEX).toBeInstanceOf(RegExp);
    expect(MPESA_CODE_REGEX.source).toBe('^[A-Z0-9]{10}$');
  });

  it('imports ORDER_STATUSES constant', () => {
    expect(ORDER_STATUSES).toEqual([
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
  });
});