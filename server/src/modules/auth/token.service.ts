import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Types } from 'mongoose';
import { env } from '../../config/env';
import { unauthorized } from '../../utils/errors';
import { RefreshTokenModel } from './refreshToken.model';

const DAY_MS = 86_400_000;
export const REFRESH_LIFETIME_MS = env.REFRESH_TOKEN_DAYS * DAY_MS;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function signAccessToken(userId: Types.ObjectId): string {
  return jwt.sign({}, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: userId.toString(),
    expiresIn: env.ACCESS_TOKEN_MINUTES * 60,
  });
}

/** Returns the user ID inside a valid access token. */
export function verifyAccessToken(token: string): string {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'object' && payload.sub) return payload.sub;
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
    await endFamilyOf(tokenHash);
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

async function endFamilyOf(tokenHash: string) {
  const known = await RefreshTokenModel.findOne({ tokenHash });
  if (known) await RefreshTokenModel.deleteMany({ familyId: known.familyId });
}

export const endSession = (token: string) => endFamilyOf(hashToken(token));

export async function endAllSessions(user: Types.ObjectId): Promise<void> {
  await RefreshTokenModel.deleteMany({ user });
}
