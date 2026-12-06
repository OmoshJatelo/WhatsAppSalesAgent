import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { logger } from './utils/logger.js';

const config = loadConfig();

const app = createApp({
  whatsapp: {
    verifyToken: config.WHATSAPP_VERIFY_TOKEN,
    appSecret: config.WHATSAPP_APP_SECRET,
  },
});

app.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, 'Server running');
});