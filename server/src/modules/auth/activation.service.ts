import { cleanActivationCode, type Role } from '@ums/shared';
import { areDemoAccountsAllowed, isDemoAccount } from '../../config/demoAccounts';
import { inTransaction } from '../../config/db';
import { logger } from '../../config/logger';
import { AppError } from '../../utils/errors';
import { hashPassword, verifyPassword } from '../../utils/password';
import { logChanges } from '../audit/audit.service';
import { accountEntry } from '../users/account.service';
import { UserModel, type User } from '../users/user.model';
import type { ActivateInput, ActivationCodeInput } from './auth.schema';
import { endAllSessions } from './token.service';

/** One answer for every reason, so nobody can find out which IDs exist. The reason is not logged either. */
const activationFailed = () =>
  new AppError(
    400,
    'ACTIVATION_FAILED',
    'This ID and code do not work. Check both, or ask the administrator for a new code',
  );

/** Admin and registrar are left out: they never activate their account on the public page. */
const openAccount = () => ({
  role: { $in: ['student', 'teacher'] as Role[] },
  isActive: true,
  needsActivation: true,
  activationExpiresAt: { $gt: new Date() },
});

/** Always compares one hash, so an unknown ID takes as long as a wrong code. */
async function findByCode({ loginId, code }: ActivationCodeInput, ip?: string): Promise<User> {
  const user = await UserModel.findOne({ loginId: loginId.toLowerCase(), ...openAccount() })
    .select('+activationHash')
    .lean<User>();
  const isCorrect = await verifyPassword(cleanActivationCode(code), user?.activationHash);
  if (!user || !isCorrect || (isDemoAccount(user) && !areDemoAccountsAllowed)) {
    logger.info({ ip }, 'Activation failed');
    throw activationFailed();
  }
  return user;
}

export async function checkCode(input: ActivationCodeInput, ip?: string): Promise<void> {
  await findByCode(input, ip);
}

/** Uses the code up and sets the password. Of two requests with one code only the first succeeds. */
export async function activateAccount(input: ActivateInput, ip?: string): Promise<void> {
  const user = await findByCode(input, ip);
  const passwordHash = await hashPassword(input.password);
  await inTransaction(async (session) => {
    const result = await UserModel.updateOne(
      { _id: user._id, activationHash: user.activationHash, ...openAccount() },
      {
        passwordHash,
        needsActivation: false,
        mustChangePassword: false,
        activationHash: null,
        activationExpiresAt: null,
        $inc: { sessionVersion: 1 },
      },
      { session },
    );
    if (result.modifiedCount === 0) throw activationFailed();
    await logChanges([accountEntry(user._id, 'account.activate', user.loginId, 'not_activated', 'active')], session);
  });
  await endAllSessions(user._id);
}
