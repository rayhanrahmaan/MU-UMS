import type { Types } from 'mongoose';
import { connectDatabase, disconnectDatabase, inTransaction } from '../config/db';
import { RefreshTokenModel } from '../modules/auth/refreshToken.model';
import { UserModel } from '../modules/users/user.model';
import { hashPassword } from '../utils/password';
import { demoLogins, printDemoLogins, readDemoPasswords, requireOwnDatabase } from './demoLogins';

/** Raising the session version ends every login of the account. An unused code stops working too. */
const signedOut = {
  activationHash: null,
  activationExpiresAt: null,
  mustChangePassword: false,
  $inc: { sessionVersion: 1 },
};

const passwords = readDemoPasswords();
const loginIds = demoLogins.map(({ loginId }) => loginId as string);

try {
  await connectDatabase();
  requireOwnDatabase();
  const hashes = new Map<string, string>();
  for (const [loginId, password] of passwords) hashes.set(loginId, await hashPassword(password));

  const { found, waiting } = await inTransaction(async (session) => {
    const logins = await UserModel.find({ loginId: { $in: loginIds } }, 'loginId isActive').session(session).lean();
    for (const { _id, loginId } of logins) {
      await UserModel.updateOne(
        { _id },
        { ...signedOut, passwordHash: hashes.get(loginId), needsActivation: false },
        { session },
      );
    }
    // Only accounts with the address that the seed gives. People that you added with another address stay as they are.
    const others = await UserModel.find(
      {
        role: { $in: ['student', 'teacher'] },
        loginId: { $nin: loginIds },
        $expr: { $eq: ['$email', { $concat: ['$loginId', '@example.com'] }] },
      },
      '_id',
    )
      .session(session)
      .lean();
    const ids: Types.ObjectId[] = others.map(({ _id }) => _id);
    await UserModel.updateMany(
      { _id: { $in: ids } },
      { ...signedOut, passwordHash: null, needsActivation: true },
      { session },
    );
    await RefreshTokenModel.deleteMany({ user: { $in: [...logins.map(({ _id }) => _id), ...ids] } }, { session });
    return { found: logins, waiting: ids.length };
  });

  console.log(`${found.length} demo accounts have their password from server/.env, ${waiting} are not activated.`);
  console.log('All of them are signed out. Restart a running app to end its open live connections too.');
  for (const loginId of loginIds) {
    const user = found.find((item) => item.loginId === loginId);
    if (!user) console.warn(`  ${loginId} does not exist. Run "npm run seed" first.`);
    else if (!user.isActive) console.warn(`  ${loginId} is deactivated. Reactivate it on the Users page.`);
  }
  printDemoLogins();
} catch (error) {
  console.error('The demo passwords were not changed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
