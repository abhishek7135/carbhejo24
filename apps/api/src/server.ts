import http from 'node:http';

import { createApp } from './app.js';
import { attachSocketServer } from './common/socket/index.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const start = async () => {
  await connectDatabase();
  const app = createApp();
  const server = http.createServer(app);
  attachSocketServer(server);

  server.listen(env.API_PORT, () => {
    logger.info({ port: env.API_PORT }, 'CarBhejo API is listening');
  });
};

start().catch((error) => {
  logger.error(error, 'Failed to start server');
  process.exit(1);
});
