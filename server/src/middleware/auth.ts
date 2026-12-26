import type { Request, RequestHandler } from 'express';
import type { Types } from 'mongoose';
import type { Role } from '@ums/shared';
import { loadSessionUser } from '../modules/auth/sessionUser';
import { forbidden, unauthorized } from '../utils/errors';
import { userLimiter } from './rateLimit';

export interface CurrentUser {
  id: Types.ObjectId;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: CurrentUser;
    }
  }
}

function authenticate(allowTemporaryPassword: boolean): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthorized();

    const user = await loadSessionUser(token);
    if (user.mustChangePassword && !allowTemporaryPassword) {
      throw forbidden('Choose your own password first', 'PASSWORD_CHANGE_REQUIRED');
    }
    req.currentUser = { id: user._id, role: user.role };
    await userLimiter(req, res, next);
  };
}

export const requireAuth = authenticate(false);
/** Only for the account routes that an older account with a temporary password still needs. */
export const requireAuthForPasswordChange = authenticate(true);

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(currentUser(req).role)) throw forbidden();
    next();
  };

export function currentUser(req: Request): CurrentUser {
  if (!req.currentUser) throw unauthorized();
  return req.currentUser;
}
