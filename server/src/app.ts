import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { API_BASE } from '@ums/shared';
import { env } from './config/env';
import { apiNotFound, errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimit';
import { securityHeaders } from './middleware/securityHeaders';
import { apiRouter } from './routes';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(securityHeaders);
  // Before the body is read, so a refused request costs almost nothing.
  app.use(API_BASE, apiLimiter);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use(API_BASE, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(API_BASE, apiRouter);
  app.use('/api', apiNotFound);

  // The built client is served from the same origin. In development Vite serves it.
  const clientDist = resolve(env.CLIENT_DIST);
  const indexFile = join(clientDist, 'index.html');
  if (existsSync(indexFile)) {
    app.use('/assets', express.static(join(clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(clientDist, { index: false }));
    app.get('/{*path}', (_req, res) => {
      res.set('Cache-Control', 'no-cache').sendFile(indexFile);
    });
  }

  app.use(errorHandler);
  return app;
}
