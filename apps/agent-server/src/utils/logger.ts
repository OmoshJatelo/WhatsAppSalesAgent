import pino from 'pino';

const redactPaths = [
  'req.headers.authorization',
  'req.headers["x-hub-signature-256"]',
  'req.body.entry[*].changes[*].value.messages[*].from',
  'res.headers["set-cookie"]',
];

export function createLogger(destination?: pino.DestinationStream) {
  const isProduction = process.env.NODE_ENV === 'production';
  const options: pino.LoggerOptions = {
    level: process.env.LOG_LEVEL || 'info',
    redact: { paths: redactPaths, censor: '[REDACTED]' },
  };
  if (!destination && !isProduction) {
    options.transport = { target: 'pino-pretty' };
  }
  return pino(options, destination);
}

export const logger = createLogger();

export function maskPhone(phone: string): string {
  if (phone.length <= 4) return '****';
  return phone.slice(0, 3) + '****' + phone.slice(-2);
}
