import express from 'express';
import type { Request, Response } from 'express';
import { verifySignature } from './whatsapp.signature.js';
import { logger } from '../utils/logger.js';

export function createWhatsappRouter(options: { verifyToken: string; appSecret: string }): express.Router {
  const router = express.Router();

  router.get('/', (req: Request, res: Response) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (
      typeof mode === 'string' &&
      typeof token === 'string' &&
      typeof challenge === 'string' &&
      mode === 'subscribe' &&
      token === options.verifyToken
    ) {
      res.status(200).type('text/plain').send(challenge);
    } else {
      res.sendStatus(403);
    }
  });

  router.post('/', express.raw({ type: 'application/json' }), (req: Request, res: Response) => {
    const rawBody = req.body as Buffer;
    const signatureHeader = req.headers['x-hub-signature-256'] as string | undefined;

    if (!verifySignature(rawBody, signatureHeader, options.appSecret)) {
      return res.sendStatus(401);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.sendStatus(400);
    }

    const payload = parsed as { object?: string; entry?: unknown[] };
    logger.debug({ object: payload.object, entryCount: payload.entry?.length ?? 0 }, 'WhatsApp webhook received');

    res.sendStatus(200);
  });

  return router;
}