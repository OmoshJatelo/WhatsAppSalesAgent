import express from 'express';
import { createWhatsappRouter } from './webhooks/whatsapp.routes.js';

export interface AppOptions {
  whatsapp: {
    verifyToken: string;
    appSecret: string;
  };
}

export function createApp(options: AppOptions): express.Express {
  const app = express();

  app.use('/webhooks/whatsapp', createWhatsappRouter(options.whatsapp));

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}