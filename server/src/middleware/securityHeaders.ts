import type { RequestHandler } from 'express';
import helmet from 'helmet';
import { isProduction } from '../config/env';

const headers = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      // The QR scanner reads the camera picture in a worker that it creates from a blob.
      workerSrc: ["'self'", 'blob:'],
      // The scanner also draws its frame with inline styles.
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      fontSrc: ["'self'", 'data:'],
      mediaSrc: ["'self'", 'blob:'],
      // Covers the API and, in current browsers, the WebSocket of the same address.
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  frameguard: { action: 'deny' },
  // The address of a transcript check holds a private token, so no other site may see it.
  referrerPolicy: { policy: 'no-referrer' },
  // Browsers remember this for months, so it must never be sent from a local address.
  strictTransportSecurity: isProduction ? { maxAge: 15_552_000, includeSubDomains: false } : false,
});

/** The camera stays open for this site, because students scan the attendance code with it. */
const permissions: RequestHandler = (_req, res, next) => {
  res.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()');
  next();
};

export const securityHeaders: RequestHandler[] = [headers, permissions];
