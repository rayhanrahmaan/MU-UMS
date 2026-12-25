import { z } from 'zod';
import { findPeriodProblem, MEETING_KINDS, ROOM_TYPES, TERMS, TIME_PATTERN } from '@ums/shared';
import { objectId, pageQuery } from '../../utils/validation';

const text = (max: number) => z.string().trim().min(1, 'This field is required').max(max);
const whole = (min: number, max: number) => z.number('Enter a number').int('Enter a whole number').min(min).max(max);
const credits = z.number('Enter a number').min(0.5).max(30).multipleOf(0.25, 'Use steps of 0.25');

export const listQuery = pageQuery.extend({
  archived: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
});
export type ListQuery = z.infer<typeof listQuery>;

export const departmentSchema = z.object({
  name: text(120),
  short: text(10).toUpperCase(),
  idCode: z
    .string()
    .trim()
    .regex(/^(\d{3})?$/, 'Use exactly 3 digits, or leave it empty')
    .nullable()
    .transform((value) => value || null),
});

export const programSchema = z.object({
  name: text(160),
  department: objectId,
  totalCredits: z.number('Enter a number').min(1).max(300),
});

export const cohortSchema = z.object({
  program: objectId,
  batch: whole(1, 999),
  label: text(30)
    .toUpperCase()
    .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Use letters, numbers and dashes, for example CSE-59-A'),
  size: whole(1, 500),
});

export const courseSchema = z.object({
  code: text(20)
    .toUpperCase()
    .regex(/^[A-Z]{2,5}[- ]?\d{3,4}[A-Z]?$/, 'Use a code such as CSE-311'),
  title: text(160),
  credits,
  department: objectId,
  prerequisites: z
    .array(objectId)
    .max(10)
    .transform((ids) => [...new Set(ids)]),
  meetings: z
    .array(
      z.object({
        kind: z.enum(MEETING_KINDS),
        perWeek: whole(1, 7),
        length: whole(1, 5),
        roomType: z.enum(ROOM_TYPES),
      }),
    )
    .min(1, 'Add at least one weekly class')
    .max(4),
});

export const roomSchema = z.object({
  name: text(60),
  type: z.enum(ROOM_TYPES),
  capacity: whole(1, 1000),
});

const time = z.string().regex(TIME_PATTERN, 'Use a 24-hour time such as 09:00');
const day = z.iso.date('Choose a date').transform((value) => new Date(value));
const moment = z.iso
  .datetime({ offset: true, error: 'Choose a date and time' })
  .transform((value) => new Date(value))
  .nullable();

interface WindowInput {
  registrationOpensAt: Date | null;
  registrationClosesAt: Date | null;
}
function checkWindow({ registrationOpensAt: opens, registrationClosesAt: closes }: WindowInput, ctx: z.RefinementCtx) {
  const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (Boolean(opens) !== Boolean(closes)) {
    add(opens ? 'registrationClosesAt' : 'registrationOpensAt', 'Set both times, or leave both empty');
  } else if (opens && closes && closes <= opens) {
    add('registrationClosesAt', 'Registration must close after it opens');
  }
}

export const registrationWindowSchema = z
  .object({
    registrationOpensAt: moment,
    registrationClosesAt: moment,
    maxCredits: z.number('Enter a number').min(1).max(60),
  })
  .superRefine(checkWindow);
export type RegistrationWindowInput = z.output<typeof registrationWindowSchema>;

export const semesterSchema = z
  .object({
    term: z.enum(TERMS),
    year: whole(2000, 2100),
    startDate: day,
    endDate: day,
    registrationOpensAt: moment,
    registrationClosesAt: moment,
    maxCredits: z.number('Enter a number').min(1).max(60),
    workingDays: z
      .array(whole(0, 6))
      .min(1, 'Choose at least one day')
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
    periods: z.array(z.object({ start: time, end: time })).min(1, 'Add at least one period').max(12),
  })
  .superRefine((value, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (value.endDate <= value.startDate) add('endDate', 'The end date must be after the start date');
    checkWindow(value, ctx);
    const problem = findPeriodProblem(value.periods);
    if (problem) add('periods', problem);
  });
