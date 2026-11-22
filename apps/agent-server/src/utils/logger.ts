import pino from 'pino';

const redactPaths = [
  'req.headers.authorization',
  'req.headers["x-hub-signature-256"]',
  'req.body.entry[*].changes[*].value.messages[*].from',
  'res.headers["set-cookie"]',
];

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: { paths: redactPaths, censor: '[REDACTED]' },
  transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
});

export function maskPhone(phone: string): string {
  if (phone.length <= 4) return '****';
  return phone.slice(0, 3) + '****' + phone.slice(-2);
}