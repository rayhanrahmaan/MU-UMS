import { createServer } from 'node:http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';

const server = createServer(createApp());

try {
  await connectDatabase();
} catch (error) {
  logger.fatal({ err: error }, 'Could not connect to MongoDB. Check MONGODB_URI and the network access list');
  process.exit(1);
}
server.listen(env.PORT, () => logger.info(`Server ready on http://localhost:${env.PORT}`));

function shutdown(signal: string) {
  logger.info(`${signal} received, closing`);
  server.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
