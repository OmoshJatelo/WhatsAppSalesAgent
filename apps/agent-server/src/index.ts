import express from 'express';
import { config } from './config/env.js';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(config.PORT, () => {
  console.log(`Server running on port ${config.PORT}`);
});

export { app };