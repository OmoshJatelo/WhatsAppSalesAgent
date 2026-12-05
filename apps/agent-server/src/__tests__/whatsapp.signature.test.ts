import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { verifySignature } from '../webhooks/whatsapp.signature.js';

const appSecret = 'test_app_secret';
const body = Buffer.from('{"object":"test","entry":[]}', 'utf8');
const validSignature = crypto.createHmac('sha256', appSecret).update(body).digest('hex');
const validHeader = `sha256=${validSignature}`;

describe('verifySignature', () => {
  it('returns true for valid signature', () => {
    expect(verifySignature(body, validHeader, appSecret)).toBe(true);
  });

  it('returns false for missing header', () => {
    expect(verifySignature(body, undefined, appSecret)).toBe(false);
  });

  it('returns false for header without sha256= prefix', () => {
    expect(verifySignature(body, validSignature, appSecret)).toBe(false);
  });

  it('returns false for non-hex content', () => {
    expect(verifySignature(body, 'sha256=zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz', appSecret)).toBe(false);
  });

  it('returns false for wrong length (too short)', () => {
    expect(verifySignature(body, 'sha256=abc', appSecret)).toBe(false);
  });

  it('returns false for wrong length (too long)', () => {
    expect(verifySignature(body, 'sha256=' + 'a'.repeat(65), appSecret)).toBe(false);
  });

  it('returns false for modified body', () => {
    const modifiedBody = Buffer.from('{"object":"modified"}', 'utf8');
    expect(verifySignature(modifiedBody, validHeader, appSecret)).toBe(false);
  });

  it('returns false for wrong app secret', () => {
    expect(verifySignature(body, validHeader, 'wrong_secret')).toBe(false);
  });

  it('returns false for empty header', () => {
    expect(verifySignature(body, '', appSecret)).toBe(false);
  });

  it('returns false for header with only prefix', () => {
    expect(verifySignature(body, 'sha256=', appSecret)).toBe(false);
  });
});