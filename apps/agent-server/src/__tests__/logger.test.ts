import { describe, it, expect, vi, beforeEach } from 'vitest';
import { maskPhone } from '../utils/logger.js';

describe('maskPhone', () => {
  it('masks phone numbers correctly', () => {
    expect(maskPhone('+254712345678')).toBe('+25****78');
    expect(maskPhone('+254112345678')).toBe('+25****78');
    expect(maskPhone('0712345678')).toBe('071****78');
  });

  it('handles short strings', () => {
    expect(maskPhone('123')).toBe('****');
    expect(maskPhone('12')).toBe('****');
    expect(maskPhone('')).toBe('****');
  });

  it('handles exactly 4 characters', () => {
    expect(maskPhone('1234')).toBe('****');
  });
});