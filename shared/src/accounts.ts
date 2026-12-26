import { PASSWORD_MIN_LENGTH } from './constants';

/** Deactivated comes first: an account that was never activated can be deactivated too. */
export const ACCOUNT_STATUSES = ['not_activated', 'active', 'deactivated'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** Characters that look alike (0 O 1 I L) are left out. */
export const ACTIVATION_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ACTIVATION_CODE_LENGTH = 8;
export const ACTIVATION_CODE_DAYS = 14;

/** People may type small letters, spaces or the dash. */
export const cleanActivationCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Two groups of four are easier to read and to type. */
export const showActivationCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

const lettersAndDigits = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Why a password is not allowed, or null. The API and the forms use the same rules. */
export function findPasswordProblem(password: string, loginId: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters`;
  if (!/\p{L}/u.test(password)) return 'Use at least one letter';
  if (!/\d/.test(password)) return 'Use at least one number';
  const id = lettersAndDigits(loginId);
  if (id && lettersAndDigits(password).includes(id)) return 'Do not use your ID in the password';
  return null;
}

export const PASSWORD_LEVELS = ['Weak', 'Fair', 'Good', 'Strong'] as const;

/** 0 (weak) to 3 (strong). Repeated characters and runs such as 1234 count for nothing. */
export function passwordLevel(password: string, loginId: string): number {
  if (findPasswordProblem(password, loginId)) return 0;
  const codes = [...password.toLowerCase()].map((character) => character.codePointAt(0)!);
  const useful = codes.filter((code, index) => index === 0 || Math.abs(code - codes[index - 1]!) > 1);
  const length = Math.min(useful.length, new Set(useful).size * 2);
  const kinds: [RegExp, number][] = [
    [/\p{Ll}/u, 26],
    [/\p{Lu}/u, 26],
    [/\d/, 10],
    [/[^\p{L}\d]/u, 30],
  ];
  const choices = kinds.reduce((sum, [pattern, size]) => sum + (pattern.test(password) ? size : 0), 0);
  const bits = length * Math.log2(Math.max(choices, 10));
  return bits < 45 ? 0 : bits < 60 ? 1 : bits < 80 ? 2 : 3;
}
