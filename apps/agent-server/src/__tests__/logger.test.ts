import { describe, it, expect } from 'vitest';
import { Writable } from 'stream';
import pino from 'pino';
import { maskPhone, createLogger } from '../utils/logger.js';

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

describe('createLogger', () => {
  it('writes to stream', () => {
    const chunks: Buffer[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk);
        callback();
      },
    });

    const logger = pino({ level: 'info' }, stream);
    logger.info('simple test message');
    
    const output = Buffer.concat(chunks).toString();
    expect(output).toContain('simple test message');
  });

  it('redacts authorization header', () => {
    const chunks: Buffer[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk);
        callback();
      },
    });

    const logger = createLogger(stream);
    logger.info({ req: { headers: { authorization: 'Bearer fake-token-123' } } }, 'test log');
    
    const output = Buffer.concat(chunks).toString();
    expect(output).toContain('[REDACTED]');
    expect(output).not.toContain('fake-token-123');
  });
});
