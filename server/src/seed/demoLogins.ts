import mongoose from 'mongoose';
import { findPasswordProblem } from '@ums/shared';
import { DATABASE_NAME } from '../config/db';
import { areDemoAccountsAllowed } from '../config/demoAccounts';
import { env } from '../config/env';

/** The only demo accounts with a password. All other demo teachers and students start as "Not activated". */
export const demoLogins = [
  { loginId: 'admin', tab: 'admin', setting: 'DEMO_ADMIN_PASSWORD' },
  { loginId: 'registrar', tab: 'admin', setting: 'DEMO_REGISTRAR_PASSWORD' },
  { loginId: 't-1001', tab: 'teacher', setting: 'DEMO_TEACHER_PASSWORD' },
  { loginId: '232-115-001', tab: 'student', setting: 'DEMO_STUDENT_PASSWORD' },
  { loginId: '232-115-003', tab: 'student', setting: 'DEMO_STUDENT_PASSWORD' },
] as const;

/** Stops a script before it writes anything. Names a wrong setting and never shows its value. */
export function readDemoPasswords(): Map<string, string> {
  const problems: string[] = [];
  if (!areDemoAccountsAllowed) {
    problems.push('This is production, so demo data is off. Set ALLOW_DEMO_ACCOUNTS=true only for a public demo.');
  }
  const passwords = new Map<string, string>();
  for (const { loginId, setting } of demoLogins) {
    const password = env[setting];
    const problem = password ? findPasswordProblem(password, loginId) : 'It is empty';
    if (problem) problems.push(`${setting} in server/.env: ${problem}.`);
    else passwords.set(loginId, password!);
  }
  const used = [...new Set(demoLogins.map(({ setting }) => setting))].flatMap((setting) => env[setting] ?? []);
  if (new Set(used).size !== used.length) problems.push('The four demo passwords in server/.env must all differ.');
  if (problems.length > 0) {
    for (const problem of new Set(problems)) console.error(problem);
    process.exit(1);
  }
  return passwords;
}

/** A second guard: these scripts never write to any other database of the cluster. */
export function requireOwnDatabase() {
  if (mongoose.connection.name !== DATABASE_NAME) throw new Error(`This script only runs on "${DATABASE_NAME}"`);
}

export function printDemoLogins() {
  console.log('Demo logins. The passwords are the settings of the same name in server/.env:');
  for (const { loginId, tab, setting } of demoLogins) console.log(`  ${tab} tab: ${loginId}, ${setting}`);
}
