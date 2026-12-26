import type { CookieOptions, RequestHandler, Response } from 'express';
import { API_BASE, type SessionDto } from '@ums/shared';
import { isProduction } from '../../config/env';
import { currentUser } from '../../middleware/auth';
import { AppError, unauthorized } from '../../utils/errors';
import { toUserDto } from '../users/user.dto';
import { UserModel, type User } from '../users/user.model';
import { activateAccount, checkCode } from './activation.service';
import { activateSchema, activationCodeSchema, changePasswordSchema, loginSchema } from './auth.schema';
import * as authService from './auth.service';
import { endSession, REFRESH_LIFETIME_MS } from './token.service';

const COOKIE_NAME = 'ums_refresh';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  path: `${API_BASE}/auth`,
};

/** Also marks the cookie as secure when a phone comes through the HTTPS tunnel in development. */
const optionsFor = (res: Response): CookieOptions => ({ ...cookieOptions, secure: isProduction || res.req.secure });

function sendSession(res: Response, result: { session: SessionDto; refreshToken: string }) {
  res.cookie(COOKIE_NAME, result.refreshToken, { ...optionsFor(res), maxAge: REFRESH_LIFETIME_MS });
  res.json({ data: result.session });
}

export const login: RequestHandler = async (req, res) => {
  sendSession(res, await authService.login(loginSchema.parse(req.body), req.ip));
};

/** Answers with null when there is no cookie, which is normal for a first visit. */
export const refresh: RequestHandler = async (req, res) => {
  const token: unknown = req.cookies[COOKIE_NAME];
  if (typeof token !== 'string' || !token) {
    res.json({ data: null });
    return;
  }
  try {
    sendSession(res, await authService.refresh(token));
  } catch (error) {
    // Keep the cookie when the database failed, so the user can try again.
    if (error instanceof AppError) res.clearCookie(COOKIE_NAME, optionsFor(res));
    throw error;
  }
};

export const logout: RequestHandler = async (req, res) => {
  const token: unknown = req.cookies[COOKIE_NAME];
  if (typeof token === 'string' && token) await endSession(token);
  res.clearCookie(COOKIE_NAME, optionsFor(res));
  res.json({ data: null });
};

/** Lets the page check the code before it asks for a password. The code stays unused. */
export const checkActivation: RequestHandler = async (req, res) => {
  await checkCode(activationCodeSchema.parse(req.body), req.ip);
  res.json({ data: null });
};

export const activate: RequestHandler = async (req, res) => {
  await activateAccount(activateSchema.parse(req.body), req.ip);
  res.json({ data: null });
};

export const me: RequestHandler = async (req, res) => {
  const user = await UserModel.findById(currentUser(req).id).lean<User>();
  if (!user) throw unauthorized();
  res.json({ data: await toUserDto(user) });
};

export const changePassword: RequestHandler = async (req, res) => {
  const input = changePasswordSchema.parse(req.body);
  sendSession(res, await authService.changePassword(currentUser(req).id, input));
};
