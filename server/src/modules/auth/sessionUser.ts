import { unauthorized } from '../../utils/errors';
import { UserModel } from '../users/user.model';
import { verifyAccessToken } from './token.service';

/**
 * Loads the account of an access token. A deactivated account, a changed role and a login that was
 * ended take effect at once instead of after the token expires.
 */
export async function loadSessionUser(token: string) {
  const { userId, version } = verifyAccessToken(token);
  const user = await UserModel.findById(userId).lean();
  if (!user?.isActive || user.needsActivation || (user.sessionVersion ?? 0) !== version) {
    throw unauthorized('Your session has ended. Please sign in again', 'SESSION_ENDED');
  }
  return user;
}
