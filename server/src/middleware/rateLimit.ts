import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/errors';

interface LimitOptions {
  minutes: number;
  limit: number;
  message: string;
  key?: (req: Request) => string;
  countFailuresOnly?: boolean;
}

const ipKey = (req: Request) => ipKeyGenerator(req.ip ?? '');

export function createLimiter({ minutes, limit, message, key = ipKey, countFailuresOnly = false }: LimitOptions) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: countFailuresOnly,
    keyGenerator: key,
    handler: (_req, _res, next) => next(new AppError(429, 'RATE_LIMITED', message)),
  });
}

const message = 'Too many sign-in attempts. Wait 15 minutes and try again';

/** Stops password guessing against one account and across many accounts. */
export const loginLimiters = [
  createLimiter({ minutes: 15, limit: 60, message, countFailuresOnly: true }),
  createLimiter({
    minutes: 15,
    limit: 8,
    message,
    countFailuresOnly: true,
    key: (req) => `${ipKey(req)}|${String(req.body?.identifier ?? '').trim().toLowerCase().slice(0, 254)}`,
  }),
];

export const refreshLimiter = createLimiter({
  minutes: 5,
  limit: 300,
  message: 'Too many requests. Wait a few minutes and try again',
});

export const passwordLimiter = createLimiter({
  minutes: 15,
  limit: 10,
  message: 'Too many attempts. Wait 15 minutes and try again',
  countFailuresOnly: true,
  key: (req) => req.currentUser?.id.toString() ?? ipKey(req),
});

/** Counts per student, because a whole class can share one network address. */
export const scanLimiter = createLimiter({
  minutes: 1,
  limit: 20,
  message: 'Too many scans. Wait a minute and try again',
  key: (req) => req.currentUser?.id.toString() ?? ipKey(req),
});

/** For the public page. Counts per network address, because nobody is signed in there. */
export const verifyLimiter = createLimiter({
  minutes: 5,
  limit: 40,
  message: 'Too many checks from this network. Wait a few minutes and try again',
});

/** The news of the login page. Many people of one campus can share a network address. */
export const newsLimiter = createLimiter({
  minutes: 5,
  limit: 300,
  message: 'Too many requests from this network. Wait a few minutes and try again',
});

/** Each new notice reaches many people, so a writer cannot send them without a pause. */
export const noticeLimiter = createLimiter({
  minutes: 10,
  limit: 20,
  message: 'You published many notices. Wait a few minutes and try again',
  key: (req) => req.currentUser?.id.toString() ?? ipKey(req),
});
