import { AppError } from './errors.js';

export function normalizePhone(input: string): string {
  const cleaned = input.replace(/\s+/g, '').replace(/^\+/, '');
  
  if (/^0[17]\d{8}$/.test(cleaned)) {
    return '+254' + cleaned.slice(1);
  }
  
  if (/^254[17]\d{8}$/.test(cleaned)) {
    return '+' + cleaned;
  }
  
  if (/^\+254[17]\d{8}$/.test(input.replace(/\s+/g, ''))) {
    return input.replace(/\s+/g, '');
  }
  
  throw new AppError('INVALID_INPUT', `Invalid phone number format: ${input}`);
}

export function isValidPhone(phone: string): boolean {
  try {
    normalizePhone(phone);
    return true;
  } catch {
    return false;
  }
}