import { z } from 'zod';
import { AppError } from '../utils/errors.js';

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DEFAULT_SELLER_ID: z.string().min(1),
  WHATSAPP_TOKEN: z.string().min(1),
  WHATSAPP_VERIFY_TOKEN: z.string().min(1),
  WHATSAPP_APP_SECRET: z.string().min(1),
  WHATSAPP_PHONE_NUMBER_ID: z.string().min(1),
  LLM_BASE_URL: z.string().url(),
  LLM_API_KEY: z.string().min(1),
  LLM_MODEL: z.string().min(1),
  LLM_FALLBACK_BASE_URL: z.string().url(),
  LLM_FALLBACK_API_KEY: z.string().min(1),
  LLM_FALLBACK_MODEL: z.string().min(1),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().min(1),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  TELEGRAM_SELLER_CHAT_ID: z.string().min(1),
});

export function parseEnv(source: Record<string, string | undefined>): z.infer<typeof envSchema> {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.join('.');
      return path;
    });
    const uniqueIssues = [...new Set(issues)];
    throw new AppError('INVALID_ENV', 'Missing or invalid environment variables: ' + uniqueIssues.join(', '));
  }
  return result.data;
}

export function loadConfig(): z.infer<typeof envSchema> {
  return parseEnv(process.env);
}
