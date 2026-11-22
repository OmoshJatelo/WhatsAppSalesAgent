import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';

vi.mock('../config/env.js', () => ({
  config: {
    PORT: 3000,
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
  },
}));

describe('GET /health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});