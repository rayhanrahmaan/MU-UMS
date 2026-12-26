import type { Types } from 'mongoose';
import { portalForRole, type SessionDto } from '@ums/shared';
import { areDemoAccountsAllowed, isDemoAccount } from '../../config/demoAccounts';
import { logger } from '../../config/logger';
import { disconnectUser } from '../../sockets/io';
import { AppError, invalidField, unauthorized } from '../../utils/errors';
import { hashPassword, verifyPassword } from '../../utils/password';
import { toUserDto } from '../users/user.dto';
import { UserModel, type User } from '../users/user.model';
import type { ChangePasswordInput, LoginInput } from './auth.schema';
import { endAllSessions, issueRefreshToken, rotateRefreshToken, signAccessToken } from './token.service';

interface NewSession {
  session: SessionDto;
  refreshToken: string;
}

// Checked when the account does not exist, so both cases take the same time.
const placeholderHash = hashPassword('no-such-account');

async function createSession(user: User, refreshToken: string): Promise<NewSession> {
  return {
    session: { accessToken: signAccessToken(user._id), user: await toUserDto(user) },
    refreshToken,
  };
}

function checkDemoAccess(user: User) {
  if (areDemoAccountsAllowed || !isDemoAccount(user)) return;
  throw new AppError(403, 'DEMO_DISABLED', 'Demo accounts are turned off here. Use your own account');
}

export async function login({ portal, identifier, password }: LoginInput, ip?: string): Promise<NewSession> {
  const key = identifier.toLowerCase();
  const user = await UserModel.findOne(key.includes('@') ? { email: key } : { loginId: key })
    .select('+passwordHash')
    .lean<User>();

  const isCorrect = await verifyPassword(password, user?.passwordHash ?? (await placeholderHash));
  if (!user || !isCorrect) {
    // The address also shows whether TRUST_PROXY is right. The password and the ID are never logged.
    logger.info({ ip }, 'Sign-in failed');
    throw unauthorized('The ID or password is not correct', 'BAD_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is deactivated. Contact the administrator');
  }

  checkDemoAccess(user);

  const correctPortal = portalForRole(user.role);
  if (correctPortal !== portal) {
    throw new AppError(403, 'WRONG_PORTAL', `This account signs in through the ${correctPortal} tab`);
  }
  return createSession(user, await issueRefreshToken(user._id));
}

export async function refresh(oldToken: string): Promise<NewSession> {
  const { userId, token } = await rotateRefreshToken(oldToken);
  const user = await UserModel.findOne({ _id: userId, isActive: true }).lean<User>();
  if (!user) {
    await endAllSessions(userId);
    throw unauthorized('Your session has ended. Please sign in again', 'SESSION_ENDED');
  }
  checkDemoAccess(user);
  return createSession(user, token);
}

/** Changes the password, ends every other login and starts a new one here. */
export async function changePassword(userId: Types.ObjectId, input: ChangePasswordInput): Promise<NewSession> {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user) throw unauthorized();
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw invalidField('currentPassword', 'The current password is not correct');
  }
  user.passwordHash = await hashPassword(input.newPassword);
  user.mustChangePassword = false;
  await user.save();
  await endAllSessions(user._id);
  disconnectUser(userId.toString());
  return createSession(user.toObject(), await issueRefreshToken(user._id));
}
