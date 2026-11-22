import { describe, it, expect } from 'vitest';
import { AppError, isAppError } from '../utils/errors.js';

describe('AppError', () => {
  it('creates error with code, message, and details', () => {
    const err = new AppError('TEST_CODE', 'Test message', { foo: 'bar' });
    expect(err.code).toBe('TEST_CODE');
    expect(err.message).toBe('Test message');
    expect(err.details).toEqual({ foo: 'bar' });
    expect(err.name).toBe('AppError');
  });

  it('isAppError returns true for AppError instances', () => {
    expect(isAppError(new AppError('CODE', 'msg'))).toBe(true);
  });

  it('isAppError returns false for regular errors', () => {
    expect(isAppError(new Error('msg'))).toBe(false);
    expect(isAppError({ code: 'CODE', message: 'msg' })).toBe(false);
    expect(isAppError(null)).toBe(false);
  });
});