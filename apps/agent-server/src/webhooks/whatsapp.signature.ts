import crypto from 'crypto';

export function verifySignature(rawBody: Buffer, header: string | undefined, appSecret: string): boolean {
  if (!header) {
    return false;
  }

  const prefix = 'sha256=';
  if (!header.startsWith(prefix)) {
    return false;
  }

  const hexSignature = header.slice(prefix.length);
  if (hexSignature.length !== 64) {
    return false;
  }

  if (!/^[0-9a-f]{64}$/i.test(hexSignature)) {
    return false;
  }

  const expected = crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(hexSignature, 'hex');

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}