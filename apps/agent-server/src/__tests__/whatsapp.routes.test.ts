import { describe, it, expect } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { createApp } from '../app.js';

const testOptions = {
  whatsapp: {
    verifyToken: 'test_verify_token',
    appSecret: 'test_app_secret',
  },
};

function signBody(body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(body, 'utf8').digest('hex');
}

describe('WhatsApp webhook GET (verification)', () => {
  it('returns 200 and challenge for correct token and mode=subscribe', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'test_verify_token', 'hub.challenge': 'challenge123' });
    expect(res.status).toBe(200);
    expect(res.text).toBe('challenge123');
    expect(res.headers['content-type']).toMatch(/text\/plain/);
  });

  it('returns 403 for wrong verify token', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'wrong_token', 'hub.challenge': 'challenge123' });
    expect(res.status).toBe(403);
  });

  it('returns 403 for wrong mode', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'unsubscribe', 'hub.verify_token': 'test_verify_token', 'hub.challenge': 'challenge123' });
    expect(res.status).toBe(403);
  });

  it('returns 403 for missing hub.mode', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.verify_token': 'test_verify_token', 'hub.challenge': 'challenge123' });
    expect(res.status).toBe(403);
  });

  it('returns 403 for missing hub.verify_token', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.challenge': 'challenge123' });
    expect(res.status).toBe(403);
  });

  it('returns 403 for missing hub.challenge', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'test_verify_token' });
    expect(res.status).toBe(403);
  });

  it('returns 403 for repeated hub.challenge query param', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'test_verify_token', 'hub.challenge': ['a', 'b'] });
    expect(res.status).toBe(403);
  });
});

describe('WhatsApp webhook POST (events)', () => {
  const validBody = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1' }, { id: '2' }] });
  const validSignature = signBody(validBody, testOptions.whatsapp.appSecret);

  it('returns 200 for valid signature', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', `sha256=${validSignature}`)
      .send(validBody);
    expect(res.status).toBe(200);
  });

  it('returns 401 for modified body with old signature', async () => {
    const app = createApp(testOptions);
    const modifiedBody = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '999' }] });
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', `sha256=${validSignature}`)
      .send(modifiedBody);
    expect(res.status).toBe(401);
  });

  it('returns 401 for missing signature header', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .send(validBody);
    expect(res.status).toBe(401);
  });

  it('returns 401 for header without sha256= prefix', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', validSignature)
      .send(validBody);
    expect(res.status).toBe(401);
  });

  it('returns 401 for wrong-length hex without crashing', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', 'sha256=abc')
      .send(validBody);
    expect(res.status).toBe(401);
  });

  it('returns 400 for malformed JSON with valid signature', async () => {
    const app = createApp(testOptions);
    const malformedBody = '{ not valid json }';
    const signature = signBody(malformedBody, testOptions.whatsapp.appSecret);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', `sha256=${signature}`)
      .send(malformedBody);
    expect(res.status).toBe(400);
  });

  it('returns 401 for non-hex characters in signature', async () => {
    const app = createApp(testOptions);
    const res = await request(app)
      .post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', 'sha256=zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz')
      .send(validBody);
    expect(res.status).toBe(401);
  });
});