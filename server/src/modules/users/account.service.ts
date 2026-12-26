import { Types } from 'mongoose';
import { ACTIVATION_CODE_DAYS, type AccountStatus, type AuditAction, type IssuedCode } from '@ums/shared';
import { inTransaction } from '../../config/db';
import { createActivationCode, hashPassword } from '../../utils/password';
import { logChanges, type NewAuditEntry } from '../audit/audit.service';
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
  );

/** An entry of the audit log. It names the account and never holds a code or a password. */
export const accountEntry = (
  actor: Types.ObjectId,
  action: Extract<AuditAction, `account.${string}`>,
  loginId: string,
  before: AccountStatus | null,
  after: AccountStatus,
): NewAuditEntry => ({ actor, action, section: null, student: null, part: null, subject: loginId, before, after });

/** A new code and the fields that store it. The code itself is returned once and never stored as text. */
export async function prepareActivation() {
  const code = createActivationCode();
  const expiresAt = new Date(Date.now() + ACTIVATION_CODE_DAYS * 86_400_000);
  return {
    code,
    expiresAt,
    fields: { needsActivation: true, activationHash: await hashPassword(code), activationExpiresAt: expiresAt },
  };
}

/** Creates accounts without a password and their profiles together. Either all of them are saved or none. */
export async function createAccounts(actor: Types.ObjectId, accounts: NewAccount[]): Promise<IssuedCode[]> {
  const prepared = await Promise.all(
    accounts.map(async (account) => ({
      account,
      activation: await prepareActivation(),
      userId: new Types.ObjectId(),
    })),
  );

  await inTransaction(async (session) => {
    await UserModel.insertMany(
      prepared.map(({ account, activation, userId }) => ({
        _id: userId,
        loginId: account.loginId,
        email: account.email,
        role: account.role,
        ...activation.fields,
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
    await logChanges(
      accounts.map(({ loginId }) => accountEntry(actor, 'account.create', loginId, null, 'not_activated')),
      session,
    );
  });

  return prepared.map(({ account, activation }) => ({
    name: account.profile.name,
    loginId: account.loginId,
    email: account.email,
    code: activation.code,
    expiresAt: activation.expiresAt.toISOString(),
  }));
}
