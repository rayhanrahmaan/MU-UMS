import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Types } from 'mongoose';
import { env } from '../../config/env';
import { disconnectUser } from '../../sockets/io';
import { unauthorized } from '../../utils/errors';
import { RefreshTokenModel } from './refreshToken.model';

const DAY_MS = 86_400_000;
export const REFRESH_LIFETIME_MS = env.REFRESH_TOKEN_DAYS * DAY_MS;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function signAccessToken(user: { _id: Types.ObjectId; sessionVersion?: number }): string {
  return jwt.sign({ version: user.sessionVersion ?? 0 }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: user._id.toString(),
    expiresIn: env.ACCESS_TOKEN_MINUTES * 60,
  });
}

/** Returns the user ID and the session version inside a valid access token. */
export function verifyAccessToken(token: string): { userId: string; version: number } {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'object' && payload.sub) return { userId: payload.sub, version: Number(payload.version ?? 0) };
  } catch {
    // Expired, changed and malformed tokens all get the same answer.
  }
  throw unauthorized('Your session has expired', 'TOKEN_INVALID');
}

export async function issueRefreshToken(user: Types.ObjectId, familyId: string = randomUUID()): Promise<string> {
  const token = randomBytes(48).toString('base64url');
  await RefreshTokenModel.create({
    user,
    familyId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + REFRESH_LIFETIME_MS),
  });
  return token;
}

/**
 * Swaps a refresh token for a new one. Each token works once.
 * A second use means that the token was copied, so the whole login ends.
 */
export async function rotateRefreshToken(token: string) {
  const tokenHash = hashToken(token);
  const current = await RefreshTokenModel.findOneAndUpdate(
    { tokenHash, usedAt: null, expiresAt: { $gt: new Date() } },
    { usedAt: new Date() },
  );
  if (!current) {
    const owner = await endFamilyOf(tokenHash);
    if (owner) disconnectUser(owner.toString());
    throw unauthorized('Your session has ended. Please sign in again', 'SESSION_ENDED');
  }

  const next = await issueRefreshToken(current.user, current.familyId);

  // If a reuse ended this login while the new token was being saved, end the new token too.
  if (!(await RefreshTokenModel.exists({ _id: current._id }))) {
    await RefreshTokenModel.deleteMany({ familyId: current.familyId });
    throw unauthorized('Your session has ended. Please sign in again', 'SESSION_ENDED');
  }
  return { userId: current.user, token: next };
}

/** Returns the user whose login ended. */
async function endFamilyOf(tokenHash: string): Promise<Types.ObjectId | null> {
  const known = await RefreshTokenModel.findOne({ tokenHash });
  if (!known) return null;
  await RefreshTokenModel.deleteMany({ familyId: known.familyId });
  return known.user;
}

/** Also ends the live connections. Other logins of the same user connect again by themselves. */
export async function endSession(token: string): Promise<void> {
  const owner = await endFamilyOf(hashToken(token));
  if (owner) disconnectUser(owner.toString());
}

export async function endAllSessions(user: Types.ObjectId): Promise<void> {
  await RefreshTokenModel.deleteMany({ user });
}
