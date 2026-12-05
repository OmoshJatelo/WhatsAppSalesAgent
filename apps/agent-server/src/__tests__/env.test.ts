import { describe, it, expect } from 'vitest';
import { parseEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const validEnv = {
  PORT: '3000',
  NODE_ENV: 'test',
  LOG_LEVEL: 'info',
  DEFAULT_SELLER_ID: 'test_seller',
  WHATSAPP_TOKEN: 'test_token',
  WHATSAPP_VERIFY_TOKEN: 'test_verify',
  WHATSAPP_APP_SECRET: 'test_secret',
  WHATSAPP_PHONE_NUMBER_ID: 'test_phone_id',
  LLM_BASE_URL: 'https://api.example.com',
  LLM_API_KEY: 'test_key',
  LLM_MODEL: 'test_model',
  LLM_FALLBACK_BASE_URL: 'https://api.example.com',
  LLM_FALLBACK_API_KEY: 'test_key',
  LLM_FALLBACK_MODEL: 'test_model',
  FIREBASE_SERVICE_ACCOUNT_JSON: '{}',
  TELEGRAM_BOT_TOKEN: 'test_token',
  TELEGRAM_WEBHOOK_SECRET: 'test_secret',
  TELEGRAM_SELLER_CHAT_ID: 'test_chat',
};

describe('parseEnv', () => {
  it('valid input passes', () => {
    const config = parseEnv(validEnv);
    expect(config.PORT).toBe(3000);
    expect(config.NODE_ENV).toBe('test');
    expect(config.DEFAULT_SELLER_ID).toBe('test_seller');
  });

  it('missing DEFAULT_SELLER_ID is named in error', () => {
    const env = { ...validEnv };
    delete env.DEFAULT_SELLER_ID;
    expect(() => parseEnv(env)).toThrow(AppError);
    try {
      parseEnv(env);
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('INVALID_ENV');
      expect((e as AppError).message).toContain('DEFAULT_SELLER_ID');
      expect((e as AppError).message).not.toContain('test_seller');
    }
  });

  it('missing WHATSAPP_TOKEN is named in error', () => {
    const env = { ...validEnv };
    delete env.WHATSAPP_TOKEN;
    expect(() => parseEnv(env)).toThrow(AppError);
    try {
      parseEnv(env);
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('INVALID_ENV');
      expect((e as AppError).message).toContain('WHATSAPP_TOKEN');
      expect((e as AppError).message).not.toContain('test_token');
    }
  });

  it('missing LLM_BASE_URL is named in error', () => {
    const env = { ...validEnv };
    delete env.LLM_BASE_URL;
    expect(() => parseEnv(env)).toThrow(AppError);
    try {
      parseEnv(env);
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('INVALID_ENV');
      expect((e as AppError).message).toContain('LLM_BASE_URL');
    }
  });

  it('invalid URL variable is named in error', () => {
    const env = { ...validEnv, LLM_BASE_URL: 'not-a-url' };
    expect(() => parseEnv(env)).toThrow(AppError);
    try {
      parseEnv(env);
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('INVALID_ENV');
      expect((e as AppError).message).toContain('LLM_BASE_URL');
      expect((e as AppError).message).not.toContain('not-a-url');
    }
  });

  it('no variable value ever appears in error message', () => {
    const env = { ...validEnv, WHATSAPP_TOKEN: 'secret-token-value', LLM_API_KEY: 'secret-key-value' };
    delete env.WHATSAPP_VERIFY_TOKEN;
    try {
      parseEnv(env);
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      const message = (e as AppError).message;
      expect(message).not.toContain('secret-token-value');
      expect(message).not.toContain('secret-key-value');
    }
  });
});
