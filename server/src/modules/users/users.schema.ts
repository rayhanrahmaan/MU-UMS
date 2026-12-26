import { z } from 'zod';
import { ROLES, STUDENT_ID_PATTERN, university } from '@ums/shared';
import { objectId, pageQuery } from '../../utils/validation';

const name = z.string().trim().min(2, 'Enter the full name').max(120);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));
export const studentId = z
  .string()
  .trim()
  .regex(STUDENT_ID_PATTERN, `Use the format ${university.studentId.example}`);
export const employeeId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, 'Use 2 to 20 letters, numbers or dashes');
const unavailableSlots = z
  .array(z.string().regex(/^[0-6]-\d{1,2}$/, 'Choose slots from the grid'))
  .max(84)
  .default([])
  .transform((slots) => [...new Set(slots)].sort());
const maxPeriodsPerDay = z.number('Enter a number').int('Enter a whole number').min(1).max(12);

export const listUsersQuery = pageQuery.extend({
  roles: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(z.enum(ROLES)).min(1)),
  status: z.enum(['active', 'inactive', 'all']).default('all'),
});
export type ListUsersQuery = z.infer<typeof listUsersQuery>;

export const createStudentSchema = z.object({ studentId, name, email, cohort: objectId });
export const createTeacherSchema = z.object({
  employeeId,
  name,
  email,
  department: objectId,
  maxPeriodsPerDay,
  unavailableSlots,
});
export const createOfficeUserSchema = z.object({
  loginId: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9._-]{2,29}$/, 'Use 3 to 30 letters, numbers, dots or dashes. Start with a letter'),
  name,
  email,
  role: z.enum(['admin', 'staff']),
});

export const updateStudentSchema = z.object({ name, email, cohort: objectId });
export const updateTeacherSchema = z.object({
  name,
  email,
  department: objectId,
  maxPeriodsPerDay,
  unavailableSlots,
});
export const updateOfficeUserSchema = z.object({ name, email });

export const setActiveSchema = z.object({ isActive: z.boolean() });

export const importSchema = z.object({
  kind: z.enum(['student', 'teacher']),
  csv: z.string().min(1, 'The file is empty').max(500_000, 'The file is too large'),
  /** True checks the file without creating any account. */
  dryRun: z.boolean(),
});
export type ImportInput = z.infer<typeof importSchema>;

export const studentRow = z.object({
  studentId,
  name,
  email,
  cohort: z.string().trim().toUpperCase().min(1, 'Enter the cohort label'),
});
export const teacherRow = z.object({
  employeeId,
  name,
  email,
  department: z.string().trim().toUpperCase().min(1, 'Enter the department short name'),
});
