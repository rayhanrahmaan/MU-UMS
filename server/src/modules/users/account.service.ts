import { Types } from 'mongoose';
import type { IssuedCredential, Role } from '@ums/shared';
import { inTransaction } from '../../config/db';
import { createTemporaryPassword, hashPassword } from '../../utils/password';
import { StudentModel } from './student.model';
import { TeacherModel } from './teacher.model';
import { UserModel } from './user.model';

interface AccountBase {
  loginId: string;
  email: string;
}

export type NewAccount = AccountBase &
  (
    | { role: 'student'; profile: { studentId: string; name: string; program: Types.ObjectId; cohort: Types.ObjectId } }
    | {
        role: 'teacher';
        profile: {
          employeeId: string;
          name: string;
          department: Types.ObjectId;
          maxPeriodsPerDay?: number;
          unavailableSlots?: string[];
        };
      }
    | { role: Extract<Role, 'admin' | 'staff'>; profile: { name: string } }
  );

/**
 * Creates accounts and their profiles together. Either all of them are saved or none.
 * The temporary passwords are returned once and never stored as text.
 */
export async function createAccounts(accounts: NewAccount[]): Promise<IssuedCredential[]> {
  const prepared = await Promise.all(
    accounts.map(async (account) => {
      const temporaryPassword = createTemporaryPassword();
      return {
        account,
        temporaryPassword,
        passwordHash: await hashPassword(temporaryPassword),
        userId: new Types.ObjectId(),
      };
    }),
  );

  await inTransaction(async (session) => {
    await UserModel.insertMany(
      prepared.map(({ account, passwordHash, userId }) => ({
        _id: userId,
        loginId: account.loginId,
        email: account.email,
        role: account.role,
        name: account.role === 'admin' || account.role === 'staff' ? account.profile.name : null,
        passwordHash,
      })),
      { session },
    );
    const students = prepared.flatMap(({ account, userId }) =>
      account.role === 'student' ? [{ ...account.profile, user: userId }] : [],
    );
    const teachers = prepared.flatMap(({ account, userId }) =>
      account.role === 'teacher' ? [{ ...account.profile, user: userId }] : [],
    );
    if (students.length > 0) await StudentModel.insertMany(students, { session });
    if (teachers.length > 0) await TeacherModel.insertMany(teachers, { session });
  });

  return prepared.map(({ account, temporaryPassword }) => ({
    name: account.profile.name,
    loginId: account.loginId,
    email: account.email,
    temporaryPassword,
  }));
}
