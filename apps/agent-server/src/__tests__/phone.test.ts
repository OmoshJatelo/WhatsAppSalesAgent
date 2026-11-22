import { describe, it, expect } from 'vitest';
import { normalizePhone, isValidPhone } from '../utils/phone.js';
import { AppError } from '../utils/errors.js';

describe('normalizePhone', () => {
  const validCases = [
    { input: '0712345678', expected: '+254712345678' },
    { input: '0112345678', expected: '+254112345678' },
    { input: '254712345678', expected: '+254712345678' },
    { input: '254112345678', expected: '+254112345678' },
    { input: '+254712345678', expected: '+254712345678' },
    { input: '+254112345678', expected: '+254112345678' },
    { input: ' 0712 345 678 ', expected: '+254712345678' },
    { input: '+254 712 345 678', expected: '+254712345678' },
  ];

  for (const { input, expected } of validCases) {
    it(`converts "${input}" to "${expected}"`, () => {
      expect(normalizePhone(input)).toBe(expected);
    });
  }

  const invalidCases = [
    '071234567',      // too short
    '07123456789',    // too long
    '0812345678',     // invalid prefix
    '254812345678',   // invalid prefix
    '+254812345678',  // invalid prefix
    '1234567890',     // no valid prefix
    '',               // empty
    'abcdefghij',     // non-numeric
  ];

  for (const input of invalidCases) {
    it(`throws INVALID_INPUT for "${input}"`, () => {
      expect(() => normalizePhone(input)).toThrow(AppError);
      try {
        normalizePhone(input);
      } catch (e) {
        expect(e).toBeInstanceOf(AppError);
        expect((e as AppError).code).toBe('INVALID_INPUT');
      }
    });
  }
});

describe('isValidPhone', () => {
  it('returns true for valid formats', () => {
    expect(isValidPhone('0712345678')).toBe(true);
    expect(isValidPhone('+254712345678')).toBe(true);
    expect(isValidPhone('254712345678')).toBe(true);
  });

  it('returns false for invalid formats', () => {
    expect(isValidPhone('071234567')).toBe(false);
    expect(isValidPhone('0812345678')).toBe(false);
    expect(isValidPhone('')).toBe(false);
    expect(isValidPhone('invalid')).toBe(false);
  });
});