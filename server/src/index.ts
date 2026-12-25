import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';

const server = createServer(createApp());
server.listen(env.PORT, () => logger.info(`Server ready on http://localhost:${env.PORT}`));

function shutdown(signal: string) {
  logger.info(`${signal} received, closing`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
