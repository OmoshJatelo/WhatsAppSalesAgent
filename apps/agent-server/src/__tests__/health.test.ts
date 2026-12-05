import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const testOptions = {
  whatsapp: {
    verifyToken: 'test_verify_token',
    appSecret: 'test_app_secret',
  },
};

describe('GET /health', () => {
  it('returns ok', async () => {
    const app = createApp(testOptions);
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});