import type { Request, RequestHandler } from 'express';
import type { Types } from 'mongoose';
import type { Role } from '@ums/shared';
import { verifyAccessToken } from '../modules/auth/token.service';
import { UserModel } from '../modules/users/user.model';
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

/**
 * Reads the access token and loads the account, so a deactivated user or a changed role
 * takes effect at once instead of after the token expires.
 */
function authenticate(allowTemporaryPassword: boolean): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthorized();

    const user = await UserModel.findById(verifyAccessToken(token)).lean();
    if (!user?.isActive) throw unauthorized('Your session has ended. Please sign in again', 'SESSION_ENDED');
    if (user.mustChangePassword && !allowTemporaryPassword) {
      throw forbidden('Change your temporary password first', 'PASSWORD_CHANGE_REQUIRED');
    }
    req.currentUser = { id: user._id, role: user.role };
    await userLimiter(req, res, next);
  };
}

export const requireAuth = authenticate(false);
/** Only for the account routes that a user with a temporary password still needs. */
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
